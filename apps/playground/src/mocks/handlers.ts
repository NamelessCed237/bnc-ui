import type { CrudFilter, FilterOperator, GetListParams, HttpError } from '@bncui/ui';
import { memoryDataProvider } from '@bncui/ui/providers/memory';
import { delay, http, HttpResponse } from 'msw';
import { seed } from 'demo-shared';
import { taskSeed } from '../tasks';

// Faux backend REST du playground (conventions json-server / Refine simple-rest).
// Les données vivent dans le navigateur (localStorage) : les modifications survivent au rechargement.

export const API_URL = '/api';
export const db = memoryDataProvider({ ...seed, tasks: taskSeed }, { persistKey: 'playground-db' });

const SUFFIXES: Array<[string, FilterOperator]> = [
  ['_ne', 'ne'],
  ['_lte', 'lte'],
  ['_gte', 'gte'],
  ['_lt', 'lt'],
  ['_gt', 'gt'],
  ['_like', 'contains'],
  ['_nnull', 'nnull'],
  ['_null', 'null'],
];
const RESERVED = new Set(['_start', '_end', '_sort', '_order', 'q']);

/** Paramètres d'URL → requête getList (inverse de `toRestQuery`). */
function parseQuery(params: URLSearchParams): Omit<GetListParams, 'resource'> {
  const filters: CrudFilter[] = [];
  for (const key of new Set(params.keys())) {
    if (RESERVED.has(key)) continue;
    const values = params.getAll(key);
    const suffix = SUFFIXES.find(([end]) => key.endsWith(end));
    if (suffix) {
      const field = key.slice(0, -suffix[0].length);
      filters.push(
        suffix[1] === 'ne' && values.length > 1
          ? { field, operator: 'nin', value: values }
          : { field, operator: suffix[1], value: values[0] },
      );
    } else {
      filters.push(
        values.length > 1
          ? { field: key, operator: 'in', value: values }
          : { field: key, operator: 'eq', value: values[0] },
      );
    }
  }
  const start = Number(params.get('_start') ?? 0);
  const end = Number(params.get('_end') ?? 0);
  const sortFields = params.get('_sort')?.split(',').filter(Boolean) ?? [];
  const orders = params.get('_order')?.split(',') ?? [];
  return {
    filters,
    search: params.get('q') ?? undefined,
    sorters: sortFields.map((field, index) => ({
      field,
      order: orders[index] === 'desc' ? 'desc' : 'asc',
    })),
    pagination:
      end > start
        ? { current: Math.floor(start / (end - start)) + 1, pageSize: end - start }
        : undefined,
  };
}

const notFound = (error: unknown) =>
  HttpResponse.json(
    { message: (error as HttpError).message },
    { status: (error as HttpError).status ?? 500 },
  );

/** Règles « serveur » : elles montrent l'affichage des erreurs de validation renvoyées par l'API. */
async function validate(resource: string, values: Record<string, unknown>, id?: string) {
  if (resource !== 'products' || typeof values.sku !== 'string') return null;
  const { data } = await db.getList<{ id: number }>({
    resource,
    filters: [{ field: 'sku', operator: 'eq', value: values.sku }],
  });
  if (data.some((product) => String(product.id) !== id)) {
    return HttpResponse.json(
      {
        message: 'Validation échouée',
        errors: { sku: 'Ce SKU est déjà utilisé par un autre produit.' },
      },
      { status: 422 },
    );
  }
  return null;
}

export const handlers = [
  http.post(`${API_URL}/uploads`, async ({ request }) => {
    await delay(400);
    const file = (await request.formData()).get('file');
    if (!(file instanceof File))
      return HttpResponse.json({ message: 'Fichier manquant' }, { status: 400 });
    const { url } = await db.upload!({ file });
    return HttpResponse.json({ url });
  }),

  http.post(`${API_URL}/_reset`, () => {
    db.reset();
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${API_URL}/:resource`, async ({ request, params }) => {
    await delay(250);
    const resource = String(params.resource);
    const url = new URL(request.url);
    // getMany : GET /products?id=1&id=2
    if (url.searchParams.has('id') && [...url.searchParams.keys()].every((key) => key === 'id')) {
      const { data } = await db.getMany!({ resource, ids: url.searchParams.getAll('id') });
      return HttpResponse.json(data);
    }
    const { data, total } = await db.getList({ resource, ...parseQuery(url.searchParams) });
    return HttpResponse.json(data, {
      headers: { 'X-Total-Count': String(total), 'Access-Control-Expose-Headers': 'X-Total-Count' },
    });
  }),

  http.get(`${API_URL}/:resource/:id`, async ({ params }) => {
    await delay(200);
    try {
      const { data } = await db.getOne<Record<string, unknown>>({
        resource: String(params.resource),
        id: String(params.id),
      });
      return HttpResponse.json(data);
    } catch (error) {
      return notFound(error);
    }
  }),

  http.post(`${API_URL}/:resource`, async ({ request, params }) => {
    await delay(400);
    const resource = String(params.resource);
    const values = (await request.json()) as Record<string, unknown>;
    const invalid = await validate(resource, values);
    if (invalid) return invalid;
    const { data } = await db.create<Record<string, unknown>>({ resource, variables: values });
    return HttpResponse.json(data, { status: 201 });
  }),

  http.patch(`${API_URL}/:resource/:id`, async ({ request, params }) => {
    await delay(400);
    const resource = String(params.resource);
    const values = (await request.json()) as Record<string, unknown>;
    const invalid = await validate(resource, values, String(params.id));
    if (invalid) return invalid;
    // Règle métier du « serveur » : la date de publication est posée à la première publication.
    if (
      resource === 'products' &&
      values.status === 'published' &&
      values.publishedAt === undefined
    ) {
      const { data: current } = await db
        .getOne<{ publishedAt?: string }>({ resource, id: String(params.id) })
        .catch(() => ({ data: {} as { publishedAt?: string } }));
      if (!current.publishedAt) values.publishedAt = new Date().toISOString();
    }
    try {
      const { data } = await db.update<Record<string, unknown>>({
        resource,
        id: String(params.id),
        variables: values,
      });
      return HttpResponse.json(data);
    } catch (error) {
      return notFound(error);
    }
  }),

  http.delete(`${API_URL}/:resource/:id`, async ({ params }) => {
    await delay(300);
    try {
      const { data } = await db.deleteOne<Record<string, unknown>>({
        resource: String(params.resource),
        id: String(params.id),
      });
      return HttpResponse.json(data);
    } catch (error) {
      return notFound(error);
    }
  }),
];
