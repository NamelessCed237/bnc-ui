import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { useT } from '../../i18n/I18nProvider';
import { humanize, useResolveText } from '../text';
import type { AnyResource, ResourceRegistry } from './registry';
import type { Id, PageAction } from './types';

const RegistryContext = createContext<ResourceRegistry | null>(null);

export function RegistryProvider({
  registry,
  children,
}: {
  registry: ResourceRegistry;
  children: ReactNode;
}) {
  return <RegistryContext.Provider value={registry}>{children}</RegistryContext.Provider>;
}

export function useResourceRegistry(): ResourceRegistry {
  const registry = useContext(RegistryContext);
  if (!registry) throw new Error('useResourceRegistry doit être utilisé dans <BncApp>.');
  return registry;
}

/** Registre, ou null hors de <BncApp> (composants utilisés seuls). */
export function useOptionalResourceRegistry(): ResourceRegistry | null {
  return useContext(RegistryContext);
}

/** Libellé traduit d'une resource : `label`, sinon `resources.<name>.label`, sinon le nom mis en forme. */
export function useResourceLabel() {
  const t = useT();
  const resolve = useResolveText();
  return useCallback(
    (resource: AnyResource): string =>
      resource.label !== undefined
        ? resolve(resource.label)
        : t(`resources.${resource.name}.label`, { defaultValue: humanize(resource.name) }),
    [t, resolve],
  );
}

/** URLs des pages d'une resource, pour les liens et la navigation. */
export function useResourceNavigation() {
  const registry = useResourceRegistry();
  return useMemo(
    () => ({
      list: (name: string) => registry.pathTo(name, 'list'),
      create: (name: string) => registry.pathTo(name, 'create'),
      show: (name: string, id: Id) => registry.pathTo(name, 'show', id),
      edit: (name: string, id: Id) => registry.pathTo(name, 'edit', id),
    }),
    [registry],
  );
}

interface ResourcePageContextValue {
  resource: AnyResource;
  action: PageAction;
}

const ResourcePageContext = createContext<ResourcePageContextValue | null>(null);

export function ResourcePageProvider({
  value,
  children,
}: {
  value: ResourcePageContextValue;
  children: ReactNode;
}) {
  return <ResourcePageContext.Provider value={value}>{children}</ResourcePageContext.Provider>;
}

/** Resource et action de la page courante (pages générées ou écrites à la main). */
export function useResourcePage(): ResourcePageContextValue {
  const context = useContext(ResourcePageContext);
  if (!context) throw new Error('useResourcePage doit être utilisé dans une page de resource.');
  return context;
}
