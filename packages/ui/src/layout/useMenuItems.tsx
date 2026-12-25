import { HomeOutlined } from '@ant-design/icons';
import type { MenuProps } from 'antd';
import { useMemo, type ReactNode } from 'react';
import { useBncConfig } from '../app/BncProvider';
import { useIconResolver } from '../icons';
import {
  evaluateRule,
  useAccess,
  useAuth,
  useResolveText,
  useResourceLabel,
  useResourceRegistry,
  useT,
} from '@bncui/core';

type MenuItem = NonNullable<MenuProps['items']>[number];

/** Entrée de menu avant regroupement : une resource ou une route personnalisée. */
export interface MenuEntry {
  key: string;
  path: string;
  label: string;
  icon?: ReactNode;
  order: number;
  group?: string;
  parent?: string;
  /** Nom de la resource, pour l'imbrication via menu.parent. */
  resourceName?: string;
  /** Compteur affiché en bout de ligne. */
  badge?: ReactNode;
}

/** Trie par `order`, puis par ordre de déclaration. */
function sortEntries(entries: MenuEntry[]): MenuEntry[] {
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => a.entry.order - b.entry.order || a.index - b.index)
    .map(({ entry }) => entry);
}

/** Construit l'arbre antd : groupes, puis resources imbriquées sous leur parent. */
export function buildMenuItems(
  entries: MenuEntry[],
  groupLabel: (group: string) => string,
): MenuItem[] {
  const sorted = sortEntries(entries);
  const childrenOf = new Map<string, MenuEntry[]>();
  for (const entry of sorted) {
    if (entry.parent)
      childrenOf.set(entry.parent, [...(childrenOf.get(entry.parent) ?? []), entry]);
  }
  // Un enfant dont le parent n'est pas visible (droits) remonte au premier niveau.
  const visibleNames = new Set(sorted.map((entry) => entry.resourceName).filter(Boolean));
  const topLevel = sorted.filter((entry) => !entry.parent || !visibleNames.has(entry.parent));

  const toItem = (entry: MenuEntry): MenuItem => {
    const children = entry.resourceName ? childrenOf.get(entry.resourceName) : undefined;
    if (!children?.length) {
      return {
        key: entry.key,
        icon: entry.icon,
        label: entry.label,
        ...(entry.badge !== undefined ? { extra: entry.badge } : {}),
      };
    }
    return {
      key: `${entry.key}#group`,
      icon: entry.icon,
      label: entry.label,
      children: [{ key: entry.key, label: entry.label }, ...children.map(toItem)],
    };
  };

  const items: MenuItem[] = [];
  const groups = new Map<string, MenuItem[]>();
  for (const entry of topLevel) {
    if (!entry.group) {
      items.push(toItem(entry));
      continue;
    }
    if (!groups.has(entry.group)) {
      const children: MenuItem[] = [];
      groups.set(entry.group, children);
      items.push({
        type: 'group',
        key: `group:${entry.group}`,
        label: groupLabel(entry.group),
        children,
      });
    }
    groups.get(entry.group)!.push(toItem(entry));
  }
  return items;
}

/** Clé de menu sélectionnée : l'entrée dont le chemin est le plus long préfixe de l'URL. */
export function findSelectedKey(entries: { path: string }[], pathname: string): string | undefined {
  if (pathname === '/') return '/';
  return entries
    .map((entry) => entry.path)
    .filter((path) => path !== '/' && (pathname === path || pathname.startsWith(`${path}/`)))
    .sort((a, b) => b.length - a.length)[0];
}

/** Entrées de menu visibles par l'utilisateur courant. */
export function useMenuEntries(): MenuEntry[] {
  const config = useBncConfig();
  const registry = useResourceRegistry();
  const { can } = useAccess();
  const { roles } = useAuth();
  const t = useT();
  const resolve = useResolveText();
  const resourceLabel = useResourceLabel();
  const iconOf = useIconResolver();

  return useMemo(() => {
    const entries: MenuEntry[] = [];
    if (config.home !== false) {
      entries.push({
        key: '/',
        path: '/',
        label: t('layout.home'),
        icon: <HomeOutlined />,
        order: -Infinity,
      });
    }
    registry.all.forEach((resource, index) => {
      if (resource.menu?.hidden || !resource.pages.list || !can(resource.name, 'list')) return;
      entries.push({
        key: resource.path,
        path: resource.path,
        label: resourceLabel(resource),
        icon: iconOf(resource.icon),
        order: resource.menu?.order ?? 1000 + index,
        group: resource.menu?.group,
        parent: resource.menu?.parent,
        resourceName: resource.name,
      });
    });
    (config.routes ?? []).forEach((route, index) => {
      if (!route.label || route.menu?.hidden || route.path.includes(':')) return;
      if (!evaluateRule(route.access, roles)) return;
      entries.push({
        key: route.path,
        path: route.path,
        label: resolve(route.label),
        icon: iconOf(route.icon),
        order: route.menu?.order ?? 2000 + index,
        group: route.menu?.group,
      });
    });
    return entries;
  }, [config, registry, can, roles, t, resolve, resourceLabel, iconOf]);
}

export function useMenuItems(badges?: Record<string, ReactNode>): {
  items: MenuItem[];
  entries: MenuEntry[];
} {
  const entries = useMenuEntries();
  const t = useT();
  const items = useMemo(
    () =>
      buildMenuItems(
        badges
          ? entries.map((entry) => ({ ...entry, badge: badges[entry.path] ?? entry.badge }))
          : entries,
        (group) =>
          t(`menuGroups.${group}`, {
            defaultValue: group.charAt(0).toUpperCase() + group.slice(1),
          }),
      ),
    [entries, badges, t],
  );
  return { items, entries };
}

/** Sous-menu à ouvrir pour que l'entrée sélectionnée soit visible. */
export function findOpenKey(
  entries: Pick<MenuEntry, 'path' | 'parent' | 'resourceName'>[],
  selected: string | undefined,
): string | undefined {
  const entry = entries.find((candidate) => candidate.path === selected);
  if (!entry) return undefined;
  const parent =
    entry.parent && entries.find((candidate) => candidate.resourceName === entry.parent);
  if (parent) return `${parent.path}#group`;
  const hasChildren = entries.some(
    (candidate) => entry.resourceName && candidate.parent === entry.resourceName,
  );
  return hasChildren ? `${entry.path}#group` : undefined;
}
