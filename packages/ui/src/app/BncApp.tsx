import { useCallback, useMemo, type ReactNode } from 'react';
import { AccessProvider } from '../core/access/AccessContext';
import { AuthContextProvider, useAuth } from '../core/auth/AuthContext';
import { DataRoot } from '../data/DataContext';
import { createResourceRegistry } from '../core/resources/registry';
import { RegistryProvider, useResourceRegistry } from '../core/resources/RegistryContext';
import { PageMetaProvider } from '../layout/PageMeta';
import { RouterContext, useRouterAdapter } from '../router/RouterContext';
import { BncProvider, useBncConfig } from './BncProvider';
import type { BncConfig } from './config';
import { buildRoutes } from './routes';

function AppRoutes() {
  const config = useBncConfig();
  const registry = useResourceRegistry();
  const { Routes } = useRouterAdapter();
  const routes = useMemo(() => buildRoutes(config, registry), [config, registry]);
  return <Routes routes={routes} />;
}

/** Données : providers de la config ; une erreur passe par `authProvider.onError` (ex. 401 → déconnexion). */
function AppData({ config, children }: { config: BncConfig; children: ReactNode }) {
  const { provider, logout } = useAuth();
  const onError = useCallback(
    (error: unknown) => {
      void provider?.onError?.(error).then((result) => {
        if (result.logout) void logout();
      });
    },
    [provider, logout],
  );
  return (
    <DataRoot
      dataProvider={config.dataProvider}
      dataProviders={config.dataProviders}
      queryClient={config.queryClient}
      onError={onError}
    >
      {children}
    </DataRoot>
  );
}

export interface BncAppProps {
  config: BncConfig;
  /** Affiché pendant le chargement initial d'une langue ajoutée par le projet. */
  fallback?: ReactNode;
}

/**
 * Application complète : thème, i18n, routing, authentification, permissions,
 * layout et pages générées à partir des resources.
 */
export function BncApp({ config, fallback }: BncAppProps) {
  const router = config.router;
  if (!router) {
    throw new Error(
      '[bnc-ui] <BncApp> a besoin d’un routeur : ajoutez `router: reactRouter()` dans bnc.config.ts.',
    );
  }
  const registry = useMemo(() => createResourceRegistry(config.resources), [config.resources]);
  const { Provider: RouterRoot } = router;

  return (
    <BncProvider config={config} fallback={fallback}>
      <RouterContext.Provider value={router}>
        <RouterRoot>
          <AuthContextProvider provider={config.authProvider}>
            <RegistryProvider registry={registry}>
              <AppData config={config}>
                <AccessProvider registry={registry}>
                  <PageMetaProvider>
                    <AppRoutes />
                  </PageMetaProvider>
                </AccessProvider>
              </AppData>
            </RegistryProvider>
          </AuthContextProvider>
        </RouterRoot>
      </RouterContext.Provider>
    </BncProvider>
  );
}
