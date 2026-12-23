import { type AnyField, useFieldAccess, useOptionalResourceRegistry } from '@bncui/core';
import { FieldValue } from '../fields/FieldValue';

export interface ResourceValueProps {
  resource: string;
  field: string;
  value: unknown;
  record?: Record<string, unknown>;
  /** Présentation courte, sur une ligne (carte). */
  compact?: boolean;
}

/** Une valeur affichée selon la définition du champ. Rien si le rôle ne permet pas de la voir. */
export function ResourceValue({ resource, field, value, record, compact }: ResourceValueProps) {
  const config = (useOptionalResourceRegistry()?.get(resource)?.fields?.[field] as
    AnyField | undefined) ?? { type: 'text' };
  const { canView } = useFieldAccess();
  if (!canView(config, record)) return null;
  return (
    <FieldValue
      resource={resource}
      field={field}
      config={config}
      value={value}
      record={record}
      compact={compact}
    />
  );
}
