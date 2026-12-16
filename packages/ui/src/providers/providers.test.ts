import { describe, expect, it, vi } from 'vitest';
import { applyListQuery } from '../data/query';
import { isHttpError } from '../data/types';
import { fromRefineDataProvider } from './refine';
import { memoryDataProvider } from './memory';
import { restDataProvider, toRestQuery } from './rest';

const rows = [
  { id: 1, name: 'Alpha', price: 10, status: 'draft', tags: null },
  { id: 2, name: 'Beta', price: 30, status: 'published', tags: 'x' },
  { id: 3, name: 'Gamma', price: 20, status: 'published', tags: null },
];

describe('toRestQuery', () => {
  it('suit les conventions simple-rest / json-server', () => {
    const query = toRestQuery({
      pagination: { current: 2, pageSize: 10 },
      sorters: [{ field: 'name', order: 'asc' }],
      search: 'lamp',
      filters: [
        { field: 'status', operator: 'in', value: ['draft', 'published'] },
        { field: 'price', operator: 'between', value: [5, 50] },
        { field: 'name', operator: 'contains', value: 'a' },
        { field: 'deletedAt', operator: 'null', value: true },
      ],
    });
    expect(query.toString()).toBe(
      '_start=10&_end=20&_sort=name&_order=asc&q=lamp&status=draft&status=published' +
        '&price_gte=5&price_lte=50&name_like=a&deletedAt_null=true',
    );
  });
});

describe('applyListQuery', () => {
  it('filtre, cherche, trie et pagine', () => {
    const result = applyListQuery(rows, {
      filters: [{ field: 'status', operator: 'eq', value: 'published' }],
      sorters: [{ field: 'price', order: 'desc' }],
      pagination: { current: 1, pageSize: 1 },
    });
    expect(result).toEqual({ data: [rows[1]], total: 2 });
    expect(applyListQuery(rows, { search: 'gam' }).data).toEqual([rows[2]]);
    expect(
      applyListQuery(rows, { filters: [{ field: 'price', operator: 'gte', value: '20' }] }).total,
    ).toBe(2);
    expect(
      applyListQuery(rows, { filters: [{ field: 'tags', operator: 'nnull', value: true }] }).data,
    ).toEqual([rows[1]]);
  });
});

describe('memoryDataProvider', () => {
  it('crée, lit, modifie et supprime', async () => {
    const db = memoryDataProvider({ products: rows });
    const { data: created } = await db.create<{ id: number }>({
      resource: 'products',
      variables: { name: 'Delta', price: 5 },
    });
    expect(created.id).toBe(4);
    await db.update({ resource: 'products', id: 4, variables: { price: 6 } });
    expect((await db.getOne<{ price: number }>({ resource: 'products', id: 4 })).data.price).toBe(
      6,
    );
    await db.deleteOne({ resource: 'products', id: 1 });
    const list = await db.getList({
      resource: 'products',
      sorters: [{ field: 'id', order: 'asc' }],
    });
    expect(list.total).toBe(3);
    expect(list.data.map((row) => (row as { id: number }).id)).toEqual([2, 3, 4]);
    // Les données de départ ne sont pas modifiées.
    expect(rows).toHaveLength(3);
    db.reset();
    expect((await db.getList({ resource: 'products' })).total).toBe(3);
  });

  it('renvoie une 404 pour un enregistrement absent', async () => {
    const error = await memoryDataProvider({})
      .getOne({ resource: 'products', id: 9 })
      .catch((e) => e);
    expect(isHttpError(error) && error.status).toBe(404);
  });
});

describe('restDataProvider', () => {
  const json = (body: unknown, init: ResponseInit = {}) =>
    new Response(JSON.stringify(body), {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init.headers },
    });

  it('lit le total dans X-Total-Count et envoie les en-têtes', async () => {
    const fetch = vi.fn(async () => json([rows[0]], { headers: { 'X-Total-Count': '42' } }));
    const api = restDataProvider({
      apiUrl: 'https://api.test/',
      fetch,
      headers: () => ({ Authorization: 'Bearer t' }),
    });
    const result = await api.getList({
      resource: 'products',
      pagination: { current: 1, pageSize: 5 },
    });
    expect(result).toEqual({ data: [rows[0]], total: 42 });
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.test/products?_start=0&_end=5');
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer t');
  });

  it('transforme une 422 en HttpError avec les erreurs par champ', async () => {
    const fetch = vi.fn(async () =>
      json({ message: 'Invalid', errors: { sku: 'Already used' } }, { status: 422 }),
    );
    const api = restDataProvider({ apiUrl: '/api', fetch });
    const error = await api
      .create({ resource: 'products', variables: { sku: 'A' } })
      .catch((e: unknown) => e);
    expect(isHttpError(error)).toBe(true);
    expect(error).toMatchObject({ status: 422, errors: { sku: 'Already used' } });
    const [, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"sku":"A"}');
  });
});

describe('fromRefineDataProvider', () => {
  it('traduit la pagination et la recherche vers Refine', async () => {
    const getList = vi.fn(async () => ({ data: [], total: 0 }));
    const provider = fromRefineDataProvider({
      getList,
      getOne: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      deleteOne: vi.fn(),
      getApiUrl: () => '',
    } as never);
    await provider.getList({
      resource: 'posts',
      pagination: { current: 3, pageSize: 20 },
      search: 'x',
    });
    expect(getList).toHaveBeenCalledWith(
      expect.objectContaining({
        pagination: expect.objectContaining({ current: 3, currentPage: 3, pageSize: 20 }),
        filters: [{ field: 'q', operator: 'eq', value: 'x' }],
      }),
    );
  });
});
