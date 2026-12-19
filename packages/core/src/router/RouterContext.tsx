import { createContext, useContext } from 'react';
import type { RouterAdapter } from './types';

export const RouterContext = createContext<RouterAdapter | null>(null);

/** Adaptateur de routing configuré dans bnc.config.ts. */
export function useRouterAdapter(): RouterAdapter {
  const router = useContext(RouterContext);
  if (!router) {
    throw new Error('[bnc-ui] Aucun routeur : ajoutez `router: reactRouter()` dans bnc.config.ts.');
  }
  return router;
}

/** Adaptateur de routing, ou null hors de <BncApp> (composants utilisés seuls). */
export function useOptionalRouterAdapter(): RouterAdapter | null {
  return useContext(RouterContext);
}
