import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '../auth/AuthContext';
import type { ResourceRegistry } from '../resources/registry';
import type { AccessRule, BaseRecord } from '../resources/types';

const STANDARD_ACTIONS = ['list', 'show', 'create', 'edit', 'delete', 'export'];

/** Évalue une règle d'accès. Sans règle : autorisé. */
export function evaluateRule<T>(
  rule: AccessRule<T> | undefined,
  roles: string[],
  record?: T,
): boolean {
  if (rule === undefined) return true;
  if (Array.isArray(rule)) return rule.some((role) => roles.includes(role));
  return rule({ roles, record });
}

export type CanFn = (resource: string, action: string, record?: BaseRecord) => boolean;

interface AccessContextValue {
  can: CanFn;
  /** false tant que les décisions asynchrones de `authProvider.can` ne sont pas chargées. */
  ready: boolean;
}

const AccessContext = createContext<AccessContextValue | null>(null);

const key = (resource: string, action: string) => `${resource}::${action}`;

export function AccessProvider({
  registry,
  children,
}: {
  registry: ResourceRegistry;
  children: ReactNode;
}) {
  const { roles, status, provider, identity } = useAuth();
  const customCan = provider?.can;
  // Décisions de authProvider.can, chargées une fois par session pour chaque couple resource/action.
  // Chaque jeu de décisions est rattaché à l'utilisateur qui l'a obtenu, pour ne jamais
  // réutiliser celles d'une session précédente.
  const sessionKey = status === 'authenticated' ? String(identity?.id ?? 'anonymous') : null;
  const [loaded, setLoaded] = useState<{ session: string; map: Map<string, boolean> } | null>(null);
  const decisions = loaded && loaded.session === sessionKey ? loaded.map : null;

  useEffect(() => {
    if (!customCan || sessionKey === null) return;
    let cancelled = false;
    const pairs = registry.all.flatMap((resource) =>
      [...new Set([...STANDARD_ACTIONS, ...Object.keys(resource.access ?? {})])].map(
        (action) => [resource.name, action] as const,
      ),
    );
    void Promise.all(
      pairs.map(async ([resource, action]) => {
        const allowed = await customCan({ resource, action }).catch(() => false);
        return [key(resource, action), allowed] as const;
      }),
    ).then((entries) => {
      if (!cancelled) setLoaded({ session: sessionKey, map: new Map(entries) });
    });
    return () => {
      cancelled = true;
    };
  }, [customCan, sessionKey, registry]);

  const can = useCallback<CanFn>(
    (resourceName, action, record) => {
      if (customCan) return decisions?.get(key(resourceName, action)) ?? false;
      const resource = registry.get(resourceName);
      if (!resource) return true; // route ou page hors resource : pas de règle
      return evaluateRule(resource.access?.[action], roles, record);
    },
    [customCan, decisions, registry, roles],
  );

  const value = useMemo(
    () => ({ can, ready: !customCan || decisions !== null || status !== 'authenticated' }),
    [can, customCan, decisions, status],
  );

  return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>;
}

export function useAccess(): AccessContextValue {
  const context = useContext(AccessContext);
  if (!context) throw new Error('useAccess doit être utilisé dans <BncApp>.');
  return context;
}

const ALLOW_ALL: CanFn = () => true;

/** Fonction `can`, ou « tout est permis » hors de <BncApp> (composants utilisés seuls). */
export function useCanFn(): CanFn {
  return useContext(AccessContext)?.can ?? ALLOW_ALL;
}

/** `useCan('products', 'delete', record)` → true si l'utilisateur peut le faire. */
export function useCan(resource: string, action: string, record?: BaseRecord): boolean {
  return useAccess().can(resource, action, record);
}

/** Affiche ses enfants seulement si l'action est autorisée. */
export function Can({
  resource,
  action,
  record,
  fallback = null,
  children,
}: {
  resource: string;
  action: string;
  record?: BaseRecord;
  fallback?: ReactNode;
  children: ReactNode;
}) {
  return <>{useCan(resource, action, record) ? children : fallback}</>;
}
