import {
  type CrudFilter,
  type CrudSort,
  type Id,
  useOptionalResourceRegistry,
  useResourceLabel,
} from '@bncui/core';
import { useState } from 'react';
import { RelationPicker } from '../fields/RelationPicker';

export interface ResourceSelectProps {
  /** Resource dont les enregistrements sont proposés. */
  resource: string;
  /** Champ affiché. Défaut : `recordTitle` de la resource, sinon name, title ou label. */
  labelField?: string;
  /** Sans la prop `value`, la balise garde elle-même le choix. */
  value?: Id | Id[];
  onChange?: (value: Id | Id[] | undefined) => void;
  multiple?: boolean;
  disabled?: boolean;
  /** Libellé du champ. Défaut : `placeholder`, sinon le nom de la resource. */
  label?: string;
  placeholder?: string;
  /** Filtres toujours appliqués aux choix proposés (ex. seulement les catégories actives). */
  filters?: CrudFilter[];
  sorters?: CrudSort[];
  /** Nombre de choix chargés par recherche. Défaut : 25. */
  pageSize?: number;
  /** Bouton pour vider le choix. Défaut : true. */
  allowClear?: boolean;
  error?: string;
  help?: string;
}

/**
 * Choix parmi les enregistrements d'une resource, dans une boîte de dialogue, avec recherche
 * côté serveur (sur ses champs `searchable`).
 *
 * ```tsx
 * <ResourceSelect resource="categories" value={category} onChange={setCategory} />
 * ```
 */
export function ResourceSelect(props: ResourceSelectProps) {
  const { resource, labelField, label, placeholder, onChange, ...rest } = props;
  const definition = useOptionalResourceRegistry()?.get(resource);
  const resourceLabel = useResourceLabel();
  const [inner, setInner] = useState<Id | Id[] | undefined>();
  return (
    <RelationPicker
      {...rest}
      label={label ?? placeholder ?? (definition ? resourceLabel(definition) : resource)}
      // `value={undefined}` est un choix vide contrôlé : seule l'absence de la prop compte.
      value={'value' in props ? props.value : inner}
      onChange={(value) => {
        setInner(value);
        onChange?.(value);
      }}
      target={{
        name: resource,
        resource: definition,
        labelField,
        idField: definition?.idField ?? 'id',
      }}
    />
  );
}
