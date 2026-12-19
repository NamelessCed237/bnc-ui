import { useMemo, type ReactNode } from 'react';
import {
  BncCoreProviders,
  RouterContext,
  useResourceRegistry,
  useRouterAdapter,
} from '@bncui/core';
import { PageMetaProvider } from '../layout/PageMeta';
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
  const { Provider: RouterRoot } = router;

  return (
    <BncProvider config={config} fallback={fallback}>
      <RouterContext.Provider value={router}>
        <RouterRoot>
          <BncCoreProviders config={config}>
            <PageMetaProvider>
              <AppRoutes />
            </PageMetaProvider>
          </BncCoreProviders>
        </RouterRoot>
      </RouterContext.Provider>
    </BncProvider>
  );
}
