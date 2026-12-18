import type { DataProvider, GetListParams, Id, Meta } from '../data/types';

/**
 * Forme minimale d'un data provider Refine (v4 et v5) : `@refinedev/simple-rest`,
 * `@refinedev/supabase`, `@refinedev/graphql`…  Typée librement pour ne pas dépendre de Refine.
 */
export interface RefineDataProviderLike {
  getList: (params: never) => Promise<{ data: unknown[]; total: number }>;
  getOne: (params: never) => Promise<{ data: unknown }>;
  getMany?: (params: never) => Promise<{ data: unknown[] }>;
  create: (params: never) => Promise<{ data: unknown }>;
  update: (params: never) => Promise<{ data: unknown }>;
  deleteOne: (params: never) => Promise<{ data: unknown }>;
  updateMany?: (params: never) => Promise<unknown>;
  deleteMany?: (params: never) => Promise<unknown>;
  custom?: (params: never) => Promise<{ data: unknown }>;
}

type Loose = (params: unknown) => Promise<never>;

/** Branche un data provider Refine existant sur bnc-ui. */
export function fromRefineDataProvider(refine: RefineDataProviderLike): DataProvider {
  const call = (name: keyof RefineDataProviderLike) => refine[name] as unknown as Loose;
  const getMany = refine.getMany && call('getMany');
  const updateMany = refine.updateMany && call('updateMany');
  const deleteMany = refine.deleteMany && call('deleteMany');
  const custom = refine.custom && call('custom');

  return {
    getList: ({ resource, pagination, sorters, filters, search, meta }: GetListParams) => {
      const allFilters = [...(filters ?? [])];
      // Refine n'a pas de recherche plein texte : elle passe par le filtre `q`, comme dans simple-rest.
      if (search) allFilters.push({ field: 'q', operator: 'eq', value: search });
      return call('getList')({
        resource,
        // v4 lit `current`, v5 lit `currentPage`.
        pagination: pagination
          ? {
              current: pagination.current,
              currentPage: pagination.current,
              pageSize: pagination.pageSize,
              mode: 'server',
            }
          : { mode: 'off' },
        sorters: sorters ?? [],
        filters: allFilters,
        meta,
      });
    },
    getOne: (params) => call('getOne')(params),
    ...(getMany
      ? { getMany: (params: { resource: string; ids: Id[]; meta?: Meta }) => getMany(params) }
      : {}),
    create: (params) => call('create')(params),
    update: (params) => call('update')(params),
    deleteOne: (params) => call('deleteOne')(params),
    ...(updateMany ? { updateMany: (params: unknown) => updateMany(params) } : {}),
    ...(deleteMany ? { deleteMany: (params: unknown) => deleteMany(params) } : {}),
    ...(custom
      ? {
          custom: ({ url, method, body, query, headers }) =>
            custom({ url, method, payload: body, query, headers }),
        }
      : {}),
  };
}
