import {
  type AnyField,
  type CrudFilter,
  type CrudSort,
  type Id,
  recordLabel,
  type RelationTarget,
  useFieldAccess,
  useList,
  useMany,
} from '@bncui/core';
import { useDeferredValue, useState } from 'react';
import { OptionPicker } from './OptionPicker';

type Row = Record<string, unknown>;

export interface RelationPickerProps {
  target: RelationTarget;
  label: string;
  value: unknown;
  onChange: (value: Id | Id[] | undefined) => void;
  multiple?: boolean;
  disabled?: boolean;
  error?: string;
  help?: string;
  filters?: CrudFilter[];
  sorters?: CrudSort[];
  /** Nombre de choix chargés par recherche. Défaut : 25. */
  pageSize?: number;
  allowClear?: boolean;
}

/** Choix d'enregistrements d'une resource, avec recherche côté serveur. */
export function RelationPicker({
  target,
  value,
  onChange,
  filters,
  sorters,
  pageSize = 25,
  ...picker
}: RelationPickerProps) {
  const access = useFieldAccess();
  const [query, setQuery] = useState('');
  const search = useDeferredValue(query);
  const fields = (target.resource?.fields ?? {}) as Record<string, AnyField>;
  const searchFields = Object.entries(fields)
    .filter(([, field]) => field.searchable && access.canView(field))
    .map(([key]) => key);
  const list = useList<Row>({
    resource: target.name,
    pagination: { current: 1, pageSize },
    filters: filters ?? [],
    sorters,
    search: search || undefined,
    meta: searchFields.length ? { searchFields } : undefined,
  });
  const ids = (
    Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]
  ) as Id[];
  const chosen = useMany<Row>({ resource: target.name, ids, enabled: ids.length > 0 });
  const labelOf = (record: Row) => recordLabel(target.resource, record, target.labelField);
  const options = (list.data?.data ?? []).map((record) => ({
    value: record[target.idField] as string | number,
    label: labelOf(record),
  }));
  const display = ids
    .map((id) => {
      const record = chosen.data?.find((item) => String(item[target.idField]) === String(id));
      return record ? labelOf(record) : `#${String(id)}`;
    })
    .join(', ');
  return (
    <OptionPicker
      {...picker}
      options={options}
      value={value}
      onChange={(next) => onChange(next as Id | Id[] | undefined)}
      loading={list.isLoading}
      onSearch={setQuery}
      display={display}
    />
  );
}
