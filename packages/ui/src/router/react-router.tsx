import type { ReactNode } from 'react';
import {
  BrowserRouter,
  HashRouter,
  Link,
  MemoryRouter,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
  useParams,
  useRoutes,
  type RouteObject,
} from 'react-router';
import type { AppRoute, RouterAdapter } from '@bncui/core';

export interface ReactRouterOptions {
  /** 'browser' (défaut), 'hash' pour un hébergement statique sans réécriture d'URL, 'memory' pour les tests. */
  mode?: 'browser' | 'hash' | 'memory';
  /** Préfixe d'URL si l'app n'est pas servie à la racine. */
  basename?: string;
  /** URL de départ en mode memory. */
  initialPath?: string;
  /**
   * Navigations dans une transition React. Défaut : false. Avec les transitions, l'URL change
   * avant l'écran : un tableau dont l'état est dans l'URL repartirait de l'ancienne adresse.
   */
  transitions?: boolean;
}

function toRouteObjects(routes: AppRoute[]): RouteObject[] {
  return routes.map((route) =>
    route.index
      ? { index: true, element: route.element }
      : {
          path: route.path,
          element: route.element,
          ...(route.children ? { children: toRouteObjects(route.children) } : {}),
        },
  );
}

function Routes({ routes }: { routes: AppRoute[] }) {
  return useRoutes(toRouteObjects(routes));
}

/** Adaptateur react-router (v7 et v8). */
export function reactRouter(options: ReactRouterOptions = {}): RouterAdapter {
  const { mode = 'browser', basename, initialPath = '/', transitions = false } = options;

  const Provider = ({ children }: { children: ReactNode }) => {
    if (mode === 'memory') {
      return (
        <MemoryRouter
          basename={basename}
          initialEntries={[initialPath]}
          useTransitions={transitions}
        >
          {children}
        </MemoryRouter>
      );
    }
    const Router = mode === 'hash' ? HashRouter : BrowserRouter;
    return (
      <Router basename={basename} useTransitions={transitions}>
        {children}
      </Router>
    );
  };

  return {
    Provider,
    Routes,
    Outlet,
    Link: ({ to, children, className, style, onClick }) => (
      <Link to={to} className={className} style={style} onClick={onClick}>
        {children}
      </Link>
    ),
    Navigate: ({ to, replace, state }) => <Navigate to={to} replace={replace} state={state} />,
    useLocation: () => {
      const { pathname, search, state } = useLocation();
      return { pathname, search, state: state as unknown };
    },
    useNavigate: () => {
      const navigate = useNavigate();
      return (to, navigateOptions) => void navigate(to, navigateOptions);
    },
    useParams: () => useParams(),
  };
}
