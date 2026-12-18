import type { ComponentType } from 'react';
import type { BaseRecord, PageAction, PageDefinition, Resource, ResourceDefinition } from './types';

const NAME_PATTERN = /^[a-z][a-z0-9-_]*$/i;
const PAGE_ACTIONS: PageAction[] = ['list', 'create', 'edit', 'show'];

function isComponent(value: unknown): value is ComponentType {
  // Composant fonction, ou objet React (memo, forwardRef, lazy).
  return (
    typeof value === 'function' ||
    (typeof value === 'object' && value !== null && '$$typeof' in value)
  );
}

function toPage(definition: PageDefinition<unknown> | undefined, fallback: boolean) {
  if (definition === false) return undefined;
  if (definition === undefined) return fallback ? {} : undefined;
  return isComponent(definition) ? { component: definition } : {};
}

/**
 * Déclare une resource. Toutes les pages sont présentes par défaut :
 * passez `false` pour en retirer une, ou un composant pour la remplacer.
 */
export function defineResource<T extends BaseRecord = BaseRecord>(
  definition: ResourceDefinition<T>,
): Resource<T> {
  if (!NAME_PATTERN.test(definition.name)) {
    throw new Error(
      `[bnc-ui] Nom de resource invalide : "${definition.name}" (lettres, chiffres, - et _).`,
    );
  }
  const path = `/${(definition.path ?? definition.name).replace(/^\/+|\/+$/g, '')}`;
  const pages: Resource<T>['pages'] = {};
  for (const action of PAGE_ACTIONS) {
    const page = toPage(definition[action] as PageDefinition<unknown> | undefined, true);
    if (page) pages[action] = page;
  }
  return {
    ...definition,
    path,
    idField: definition.idField ?? ('id' as keyof T & string),
    pages,
  };
}
