import { useOptionalResourceRegistry } from '../resources/RegistryContext';
import type { AnyResource, ResourceRegistry } from '../resources/registry';
import type { AnyField } from './helpers';

export interface RelationTarget {
  /** Resource liée. */
  name: string;
  resource?: AnyResource;
  labelField?: string;
  idField: string;
}

/**
 * Resource liée d'un champ `relation` : `relation` désigne une entrée de `relations`,
 * ou directement le nom d'une resource.
 */
export function resolveRelationTarget(
  registry: ResourceRegistry | null,
  resourceName: string | undefined,
  config: AnyField,
): RelationTarget | null {
  if (!config.relation) return null;
  const source = resourceName ? registry?.get(resourceName) : undefined;
  const relation = source?.relations?.[config.relation];
  const name = relation?.resource ?? config.relation;
  const resource = registry?.get(name);
  return { name, resource, labelField: relation?.labelField, idField: resource?.idField ?? 'id' };
}

export function useRelationTarget(
  resourceName: string | undefined,
  config: AnyField,
): RelationTarget | null {
  return resolveRelationTarget(useOptionalResourceRegistry(), resourceName, config);
}
