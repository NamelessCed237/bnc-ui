import { useOptionalResourceRegistry } from '../core/resources/RegistryContext';
import { RelationSelect, type RelationSelectProps } from '../fields/relations';

export interface ResourceSelectProps extends Omit<RelationSelectProps, 'target'> {
  /** Resource dont les enregistrements sont proposés. */
  resource: string;
  /** Champ affiché. Défaut : `recordTitle` de la resource, sinon name, title ou label. */
  labelField?: string;
}

/**
 * Liste déroulante des enregistrements d'une resource, avec recherche côté serveur
 * (sur ses champs `searchable`). S'utilise seule ou dans un `Form.Item`.
 *
 * ```tsx
 * <ResourceSelect resource="categories" multiple filters={[{ field: 'active', operator: 'eq', value: true }]} />
 * ```
 */
export function ResourceSelect({ resource, labelField, ...props }: ResourceSelectProps) {
  const definition = useOptionalResourceRegistry()?.get(resource);
  return (
    <RelationSelect
      {...props}
      target={{
        name: resource,
        resource: definition,
        labelField,
        idField: definition?.idField ?? 'id',
      }}
    />
  );
}
