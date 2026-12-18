import {
  HttpError,
  type CrudFilter,
  type DataProvider,
  type GetListParams,
  type Id,
} from '../data/types';

export interface RestDataProviderOptions {
  /** URL de base de l'API, ex. 'https://api.example.com' ou '/api'. */
  apiUrl: string;
  /** En-têtes ajoutés à chaque requête (jeton d'authentification…). */
  headers?: HeadersInit | (() => HeadersInit | Promise<HeadersInit>);
  /** Implémentation de fetch. Défaut : `globalThis.fetch`. */
  fetch?: typeof fetch;
  credentials?: RequestCredentials;
  /** URL d'envoi des fichiers (multipart, champ `file`, réponse `{ url }`). Défaut : `${apiUrl}/uploads`. */
  uploadUrl?: string | false;
}

const SUFFIX: Partial<Record<CrudFilter['operator'], string>> = {
  ne: '_ne',
  lt: '_lt',
  gt: '_gt',
  lte: '_lte',
  gte: '_gte',
  contains: '_like',
};

/** Paramètres d'URL d'un `getList`, selon les conventions de Refine `simple-rest` / json-server. */
export function toRestQuery(params: Omit<GetListParams, 'resource'>): URLSearchParams {
  const query = new URLSearchParams();
  if (params.pagination) {
    const { current, pageSize } = params.pagination;
    query.set('_start', String((current - 1) * pageSize));
    query.set('_end', String(current * pageSize));
  }
  if (params.sorters?.length) {
    query.set('_sort', params.sorters.map((sorter) => sorter.field).join(','));
    query.set('_order', params.sorters.map((sorter) => sorter.order).join(','));
  }
  if (params.search) query.set('q', params.search);
  for (const filter of params.filters ?? []) {
    const { field, operator, value } = filter;
    if (operator === 'in' || operator === 'eq') {
      for (const item of Array.isArray(value) ? value : [value]) query.append(field, String(item));
    } else if (operator === 'between') {
      const [min, max] = Array.isArray(value) ? value : [];
      if (min !== undefined && min !== null) query.set(`${field}_gte`, String(min));
      if (max !== undefined && max !== null) query.set(`${field}_lte`, String(max));
    } else if (operator === 'nin') {
      for (const item of Array.isArray(value) ? value : [value])
        query.append(`${field}_ne`, String(item));
    } else if (operator === 'null' || operator === 'nnull') {
      query.set(`${field}_${operator}`, 'true');
    } else {
      query.set(`${field}${SUFFIX[operator] ?? ''}`, String(value));
    }
  }
  return query;
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

/**
 * Data provider REST, compatible avec Refine `simple-rest` et json-server :
 * `GET /products?_start=0&_end=10&_sort=name&_order=asc&q=…`, total dans `X-Total-Count`,
 * `GET|PATCH|DELETE /products/:id`, `POST /products`.
 */
export function restDataProvider(options: RestDataProviderOptions): DataProvider {
  const apiUrl = options.apiUrl.replace(/\/+$/, '');
  const url = (resource: string, id?: Id) =>
    id === undefined
      ? `${apiUrl}/${resource}`
      : `${apiUrl}/${resource}/${encodeURIComponent(String(id))}`;

  async function request<T>(
    target: string,
    init: RequestInit & { json?: unknown } = {},
  ): Promise<{ data: T; response: Response }> {
    const doFetch = options.fetch ?? globalThis.fetch.bind(globalThis);
    const extra = typeof options.headers === 'function' ? await options.headers() : options.headers;
    const headers = new Headers(extra);
    headers.set('Accept', 'application/json');
    let body = init.body;
    if (init.json !== undefined) {
      headers.set('Content-Type', 'application/json');
      body = JSON.stringify(init.json);
    }
    const response = await doFetch(target, {
      ...init,
      body,
      headers,
      credentials: options.credentials ?? init.credentials,
    });
    const data = await readBody(response);
    if (!response.ok) {
      const payload = (typeof data === 'object' && data !== null ? data : {}) as {
        message?: string;
        errors?: Record<string, string | string[]>;
      };
      throw new HttpError(
        payload.message ?? response.statusText ?? 'Request failed',
        response.status,
        {
          errors: payload.errors,
          body: data,
        },
      );
    }
    return { data: data as T, response };
  }

  const uploadUrl = options.uploadUrl === false ? null : (options.uploadUrl ?? `${apiUrl}/uploads`);

  return {
    async getList<T>(params: GetListParams) {
      const query = toRestQuery(params).toString();
      const { data, response } = await request<T[]>(
        `${url(params.resource)}${query ? `?${query}` : ''}`,
      );
      const total = Number(response.headers.get('x-total-count') ?? data.length);
      return { data, total: Number.isFinite(total) ? total : data.length };
    },
    async getOne<T>({ resource, id }: { resource: string; id: Id }) {
      return { data: (await request<T>(url(resource, id))).data };
    },
    async getMany<T>({ resource, ids }: { resource: string; ids: Id[] }) {
      const query = new URLSearchParams();
      for (const id of ids) query.append('id', String(id));
      return { data: (await request<T[]>(`${url(resource)}?${query}`)).data };
    },
    async create<T>({
      resource,
      variables,
    }: {
      resource: string;
      variables: Record<string, unknown>;
    }) {
      return { data: (await request<T>(url(resource), { method: 'POST', json: variables })).data };
    },
    async update<T>({
      resource,
      id,
      variables,
    }: {
      resource: string;
      id: Id;
      variables: Record<string, unknown>;
    }) {
      return {
        data: (await request<T>(url(resource, id), { method: 'PATCH', json: variables })).data,
      };
    },
    async deleteOne<T>({ resource, id }: { resource: string; id: Id }) {
      return { data: (await request<T>(url(resource, id), { method: 'DELETE' })).data };
    },
    ...(uploadUrl === null
      ? {}
      : {
          async upload({ file }: { file: File }) {
            const form = new FormData();
            form.append('file', file);
            const { data } = await request<{ url: string }>(uploadUrl, {
              method: 'POST',
              body: form,
            });
            return { url: data.url };
          },
        }),
    async custom<T>({
      url: target,
      method,
      body,
      query,
      headers,
    }: {
      url: string;
      method: string;
      body?: unknown;
      query?: Record<string, unknown>;
      headers?: Record<string, string>;
    }) {
      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(query ?? {})) {
        if (value !== undefined && value !== null) search.set(key, String(value));
      }
      const full = /^https?:\/\//.test(target) ? target : `${apiUrl}/${target.replace(/^\/+/, '')}`;
      const { data } = await request<T>(`${full}${search.size ? `?${search}` : ''}`, {
        method: method.toUpperCase(),
        json: body,
        headers,
      });
      return { data };
    },
  };
}
