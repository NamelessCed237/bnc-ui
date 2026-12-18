import type { ComponentType, CSSProperties, ReactNode } from 'react';

/** Route rendue par l'adaptateur. `path` relatif au parent, comme dans react-router. */
export interface AppRoute {
  path?: string;
  index?: boolean;
  element: ReactNode;
  children?: AppRoute[];
}

export interface RouterLocation {
  pathname: string;
  search: string;
  state: unknown;
}

export interface NavigateOptions {
  replace?: boolean;
  state?: unknown;
}

export interface LinkProps {
  to: string;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  onClick?: () => void;
}

/**
 * Pont entre le package et une librairie de routing. Le package n'importe jamais
 * react-router directement : un autre adaptateur (Next.js, TanStack Router) suffit pour en changer.
 */
export interface RouterAdapter {
  /** Racine du routeur (ex. BrowserRouter). */
  Provider: ComponentType<{ children: ReactNode }>;
  /** Rend l'arbre de routes. */
  Routes: ComponentType<{ routes: AppRoute[] }>;
  /** Emplacement des routes enfants dans une route parente. */
  Outlet: ComponentType;
  Link: ComponentType<LinkProps>;
  /** Redirection déclarative. */
  Navigate: ComponentType<{ to: string } & NavigateOptions>;
  useLocation: () => RouterLocation;
  useNavigate: () => (to: string, options?: NavigateOptions) => void;
  useParams: () => Record<string, string | undefined>;
}
