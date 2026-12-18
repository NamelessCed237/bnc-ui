import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { DataProvider } from './types';

export const DEFAULT_PROVIDER = 'default';

interface DataContextValue {
  providers: Record<string, DataProvider>;
}

const DataContext = createContext<DataContextValue | null>(null);

export interface DataRootProps {
  /** Provider par défaut. */
  dataProvider?: DataProvider;
  /** Providers nommés, choisis par `resource.dataProvider`. */
  dataProviders?: Record<string, DataProvider>;
  /** Client TanStack Query à réutiliser (sinon un client est créé). */
  queryClient?: QueryClient;
  /** Appelé pour chaque erreur de requête ou de mutation (ex. 401 → déconnexion). */
  onError?: (error: unknown) => void;
  children: ReactNode;
}

/** Fournit les data providers et le cache des requêtes. Inclus dans <BncApp>. */
export function DataRoot({
  dataProvider,
  dataProviders,
  queryClient,
  onError,
  children,
}: DataRootProps) {
  const [ownClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            // Pas de nouvelle tentative sur une erreur client (404, 403, 422…).
            retry: (count, error) =>
              count < 2 &&
              !(
                typeof error === 'object' &&
                error &&
                'status' in error &&
                Number(error.status) < 500
              ),
          },
        },
      }),
  );

  const client = queryClient ?? ownClient;

  // Erreurs de requête et de mutation transmises à l'hôte (ex. authProvider.onError).
  useEffect(() => {
    if (!onError) return;
    const unsubscribeQueries = client.getQueryCache().subscribe((event) => {
      if (event.type === 'updated' && event.action.type === 'error') onError(event.action.error);
    });
    const unsubscribeMutations = client.getMutationCache().subscribe((event) => {
      if (event.type === 'updated' && event.action.type === 'error') onError(event.action.error);
    });
    return () => {
      unsubscribeQueries();
      unsubscribeMutations();
    };
  }, [client, onError]);

  const value = useMemo<DataContextValue>(
    () => ({
      providers: {
        ...dataProviders,
        ...(dataProvider ? { [DEFAULT_PROVIDER]: dataProvider } : {}),
      },
    }),
    [dataProvider, dataProviders],
  );

  return (
    <QueryClientProvider client={client}>
      <DataContext.Provider value={value}>{children}</DataContext.Provider>
    </QueryClientProvider>
  );
}

/** Provider de données par son nom (défaut : celui de `config.dataProvider`). */
export function useDataProvider(name: string = DEFAULT_PROVIDER): DataProvider {
  const context = useContext(DataContext);
  const provider = context?.providers[name];
  if (!provider) {
    throw new Error(
      name === DEFAULT_PROVIDER
        ? '[bnc-ui] Aucun data provider : ajoutez `dataProvider` dans bnc.config.ts.'
        : `[bnc-ui] Data provider inconnu : "${name}" (voir config.dataProviders).`,
    );
  }
  return provider;
}

export function useHasDataProvider(name: string | undefined = DEFAULT_PROVIDER): boolean {
  name ??= DEFAULT_PROVIDER;
  return Boolean(useContext(DataContext)?.providers[name]);
}

/** Tous les providers, par nom. */
export function useDataProviders(): Record<string, DataProvider> {
  return useContext(DataContext)?.providers ?? EMPTY;
}

const EMPTY: Record<string, DataProvider> = {};
