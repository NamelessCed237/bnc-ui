import { useMemo } from 'react';
import { useCanFn } from '../access/AccessContext';
import { useT } from '../i18n/I18nProvider';
import type { AnyResource } from './registry';
import { useResourceLabel, useResourceRegistry } from './RegistryContext';
import type { ResourceIcon } from './types';

export interface ResourceMenuItem {
  name: string;
  path: string;
  label: string;
  icon?: ResourceIcon;
  resource: AnyResource;
}

export interface ResourceMenuGroup {
  /** Clé du groupe (`menu.group`), absente pour les resources sans groupe. */
  key?: string;
  /** Libellé : clé `menuGroups.<group>`, sinon le nom mis en forme. */
  label?: string;
  items: ResourceMenuItem[];
}

/**
 * Menu des resources, pour toutes les plateformes : resources avec une liste, non masquées et
 * permises à l'utilisateur (`can(name, 'list')`), triées par `menu.order` puis regroupées.
 */
export function useResourceMenu(): ResourceMenuGroup[] {
  const registry = useResourceRegistry();
  const can = useCanFn();
  const t = useT();
  const label = useResourceLabel();
  return useMemo(() => {
    const items = registry.all
      .map((resource, index) => ({ resource, index }))
      .filter(
        ({ resource }) =>
          !resource.menu?.hidden && resource.pages.list && can(resource.name, 'list'),
      )
      .sort(
        (a, b) =>
          (a.resource.menu?.order ?? 1000 + a.index) - (b.resource.menu?.order ?? 1000 + b.index),
      );
    const groups: ResourceMenuGroup[] = [];
    for (const { resource } of items) {
      const key = resource.menu?.group;
      let group = groups.find((candidate) => candidate.key === key);
      if (!group) {
        group = {
          key,
          label: key
            ? t(`menuGroups.${key}`, { defaultValue: key.charAt(0).toUpperCase() + key.slice(1) })
            : undefined,
          items: [],
        };
        groups.push(group);
      }
      group.items.push({
        name: resource.name,
        path: resource.path,
        label: label(resource),
        icon: resource.icon,
        resource,
      });
    }
    return groups;
  }, [registry, can, t, label]);
}
