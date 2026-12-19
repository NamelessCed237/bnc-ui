import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export interface Crumb {
  label: string;
  /** Lien. Absent pour l'élément courant. */
  path?: string;
}

interface PageMetaContextValue {
  crumbs: Crumb[];
  setCrumbs: (crumbs: Crumb[]) => void;
}

const PageMetaContext = createContext<PageMetaContextValue | null>(null);

export function PageMetaProvider({ children }: { children: ReactNode }) {
  const [crumbs, setCrumbs] = useState<Crumb[]>([]);
  const value = useMemo(() => ({ crumbs, setCrumbs }), [crumbs]);
  return <PageMetaContext.Provider value={value}>{children}</PageMetaContext.Provider>;
}

export function useBreadcrumbs(): Crumb[] {
  return useContext(PageMetaContext)?.crumbs ?? [];
}

/**
 * Déclare le fil d'Ariane et le titre d'onglet de la page courante.
 * Les pages générées l'utilisent ; une page écrite à la main peut l'utiliser aussi.
 */
export function PageMeta({ crumbs, appName }: { crumbs: Crumb[]; appName?: string }) {
  const setCrumbs = useContext(PageMetaContext)?.setCrumbs;
  const serialized = JSON.stringify(crumbs);

  useLayoutEffect(() => {
    const parsed = JSON.parse(serialized) as Crumb[];
    setCrumbs?.(parsed);
    const title = parsed.at(-1)?.label;
    if (title || appName) document.title = [title, appName].filter(Boolean).join(' · ');
  }, [serialized, setCrumbs, appName]);

  return null;
}
