import { useMemo, type ReactNode } from 'react';
import { AccessProvider } from '../core/access/AccessContext';
import { AuthContextProvider } from '../core/auth/AuthContext';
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
              <AccessProvider registry={registry}>
                <PageMetaProvider>
                  <AppRoutes />
                </PageMetaProvider>
              </AccessProvider>
            </RegistryProvider>
          </AuthContextProvider>
        </RouterRoot>
      </RouterContext.Provider>
    </BncProvider>
  );
}
