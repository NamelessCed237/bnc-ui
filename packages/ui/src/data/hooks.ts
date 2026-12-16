import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useCallback } from 'react';
import { useOptionalResourceRegistry } from '../core/resources/RegistryContext';
import { DEFAULT_PROVIDER, useDataProviders } from './DataContext';
import type { DataProvider, GetListParams, GetListResult, Id, Meta } from './types';

interface ProviderChoice {
  /** Provider nommé. Défaut : celui de la resource (`dataProvider`), sinon le provider par défaut. */
  dataProviderName?: string;
}

/** Nom du provider d'une resource : explicite, sinon celui de sa définition, sinon le défaut. */
function useProviderName(resource: string, explicit?: string): string {
  const registry = useOptionalResourceRegistry();
  return explicit ?? registry?.get(resource)?.dataProvider ?? DEFAULT_PROVIDER;
}

/** Provider d'une resource. Absent : les requêtes échouent avec un message clair, sans casser le rendu. */
function useResourceProvider(resource: string, explicit?: string) {
  const name = useProviderName(resource, explicit);
  const provider = useDataProviders()[name];
  const get = (): DataProvider => {
    if (!provider)
      throw new Error(`[bnc-ui] Aucun data provider "${name}" pour la resource "${resource}".`);
    return provider;
  };
  return { name, get };
}

/** Clés du cache : toutes les requêtes d'une resource partagent le préfixe `['bnc', provider, resource]`. */
export const dataKeys = {
  resource: (provider: string, resource: string) => ['bnc', provider, resource] as const,
  list: (provider: string, resource: string, params: Omit<GetListParams, 'resource'>) =>
    ['bnc', provider, resource, 'list', params] as const,
  one: (provider: string, resource: string, id: Id | undefined) =>
    ['bnc', provider, resource, 'one', String(id)] as const,
  many: (provider: string, resource: string, ids: Id[]) =>
    ['bnc', provider, resource, 'many', ids.map(String)] as const,
};

export interface UseListOptions extends GetListParams, ProviderChoice {
  enabled?: boolean;
}

/** Liste paginée, triée et filtrée. Les données précédentes restent affichées pendant le chargement. */
export function useList<T = Record<string, unknown>>({
  resource,
  dataProviderName,
  enabled = true,
  ...params
}: UseListOptions): UseQueryResult<GetListResult<T>, Error> {
  const { name, get } = useResourceProvider(resource, dataProviderName);
  return useQuery({
    queryKey: dataKeys.list(name, resource, params),
    queryFn: () => get().getList<T>({ resource, ...params }),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export interface UseOneOptions extends ProviderChoice {
  resource: string;
  id: Id | undefined;
  meta?: Meta;
  enabled?: boolean;
}

export function useOne<T = Record<string, unknown>>({
  resource,
  id,
  meta,
  dataProviderName,
  enabled = true,
}: UseOneOptions): UseQueryResult<T, Error> {
  const { name, get } = useResourceProvider(resource, dataProviderName);
  return useQuery({
    queryKey: dataKeys.one(name, resource, id),
    queryFn: async () => (await get().getOne<T>({ resource, id: id as Id, meta })).data,
    enabled: enabled && id !== undefined && id !== '',
  });
}

/** Lecture groupée par identifiants (ex. libellés des relations d'une page de tableau). */
export async function fetchMany<T>(
  provider: DataProvider,
  resource: string,
  ids: Id[],
  meta?: Meta,
) {
  if (ids.length === 0) return [];
  if (provider.getMany) return (await provider.getMany<T>({ resource, ids, meta })).data;
  const results = await Promise.allSettled(
    ids.map((id) => provider.getOne<T>({ resource, id, meta })),
  );
  return results.flatMap((result) => (result.status === 'fulfilled' ? [result.value.data] : []));
}

export interface UseManyOptions extends ProviderChoice {
  resource: string;
  ids: Id[];
  meta?: Meta;
  enabled?: boolean;
}

export function useMany<T = Record<string, unknown>>({
  resource,
  ids,
  meta,
  dataProviderName,
  enabled = true,
}: UseManyOptions): UseQueryResult<T[], Error> {
  const { name, get } = useResourceProvider(resource, dataProviderName);
  // Identifiants dédoublonnés ; les valeurs d'origine (nombre ou chaîne) sont gardées pour le provider.
  const unique = [...new Map(ids.map((id) => [String(id), id])).values()].sort((a, b) =>
    String(a).localeCompare(String(b)),
  );
  return useQuery({
    queryKey: dataKeys.many(name, resource, unique),
    queryFn: () => fetchMany<T>(get(), resource, unique, meta),
    enabled: enabled && unique.length > 0,
    placeholderData: keepPreviousData,
  });
}

/** Invalide le cache d'une resource (listes, détails, relations). */
export function useInvalidate() {
  const queryClient = useQueryClient();
  const registry = useOptionalResourceRegistry();
  return useCallback(
    (resource: string, dataProviderName?: string) =>
      queryClient.invalidateQueries({
        queryKey: dataKeys.resource(
          dataProviderName ?? registry?.get(resource)?.dataProvider ?? DEFAULT_PROVIDER,
          resource,
        ),
      }),
    [queryClient, registry],
  );
}

// Les mutations reçoivent la resource à l'appel : un même hook sert pour plusieurs resources.
interface MutationBase extends ProviderChoice {
  resource: string;
  meta?: Meta;
}

/** Résolution du provider au moment de la mutation, et invalidation du cache de la resource. */
function useResolver() {
  const registry = useOptionalResourceRegistry();
  const providers = useDataProviders();
  const queryClient = useQueryClient();
  const resolve = useCallback(
    (resource: string, explicit?: string): { name: string; provider: DataProvider } => {
      const name = explicit ?? registry?.get(resource)?.dataProvider ?? DEFAULT_PROVIDER;
      const provider = providers[name];
      if (!provider) throw new Error(`[bnc-ui] Data provider inconnu : "${name}".`);
      return { name, provider };
    },
    [registry, providers],
  );
  const invalidate = useCallback(
    (name: string, resource: string) =>
      queryClient.invalidateQueries({ queryKey: dataKeys.resource(name, resource) }),
    [queryClient],
  );
  return { resolve, invalidate, queryClient };
}

export function useCreate<T = Record<string, unknown>>() {
  const { resolve, invalidate } = useResolver();
  return useMutation({
    mutationFn: async ({
      resource,
      variables,
      meta,
      dataProviderName,
    }: MutationBase & { variables: Record<string, unknown> }) => {
      const { name, provider } = resolve(resource, dataProviderName);
      const { data } = await provider.create<T>({ resource, variables, meta });
      await invalidate(name, resource);
      return data;
    },
  });
}

export function useUpdate<T = Record<string, unknown>>() {
  const { resolve, invalidate, queryClient } = useResolver();
  return useMutation({
    mutationFn: async ({
      resource,
      id,
      variables,
      meta,
      dataProviderName,
    }: MutationBase & { id: Id; variables: Record<string, unknown> }) => {
      const { name, provider } = resolve(resource, dataProviderName);
      const { data } = await provider.update<T>({ resource, id, variables, meta });
      queryClient.setQueryData(dataKeys.one(name, resource, id), data);
      await invalidate(name, resource);
      return data;
    },
  });
}

export function useDelete<T = Record<string, unknown>>() {
  const { resolve, invalidate } = useResolver();
  return useMutation({
    mutationFn: async ({ resource, id, meta, dataProviderName }: MutationBase & { id: Id }) => {
      const { name, provider } = resolve(resource, dataProviderName);
      const { data } = await provider.deleteOne<T>({ resource, id, meta });
      await invalidate(name, resource);
      return data;
    },
  });
}

export function useUpdateMany() {
  const { resolve, invalidate } = useResolver();
  return useMutation({
    mutationFn: async ({
      resource,
      ids,
      variables,
      meta,
      dataProviderName,
    }: MutationBase & { ids: Id[]; variables: Record<string, unknown> }) => {
      const { name, provider } = resolve(resource, dataProviderName);
      if (provider.updateMany) await provider.updateMany({ resource, ids, variables, meta });
      else await Promise.all(ids.map((id) => provider.update({ resource, id, variables, meta })));
      await invalidate(name, resource);
    },
  });
}

export function useDeleteMany() {
  const { resolve, invalidate } = useResolver();
  return useMutation({
    mutationFn: async ({ resource, ids, meta, dataProviderName }: MutationBase & { ids: Id[] }) => {
      const { name, provider } = resolve(resource, dataProviderName);
      if (provider.deleteMany) await provider.deleteMany({ resource, ids, meta });
      else await Promise.all(ids.map((id) => provider.deleteOne({ resource, id, meta })));
      await invalidate(name, resource);
    },
  });
}

/** Résout le provider d'une resource hors d'un composant de rendu (export, actions). */
export function useProviderResolver() {
  return useResolver().resolve;
}
