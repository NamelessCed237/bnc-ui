import { Select, Spin, Typography, type SelectProps } from 'antd';
import type { CSSProperties } from 'react';
import {
  createContext,
  useContext,
  useDeferredValue,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useOptionalResourceRegistry } from '../core/resources/RegistryContext';
import type { AnyResource, ResourceRegistry } from '../core/resources/registry';
import type { Id } from '../core/resources/types';
import { useList, useMany } from '../data/hooks';
import type { CrudFilter, CrudSort } from '../data/types';
import { useT } from '../i18n/I18nProvider';
import { recordLabel, type AnyField } from './helpers';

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
export function useRelationTarget(
  resourceName: string | undefined,
  config: AnyField,
): RelationTarget | null {
  return resolveRelationTarget(useOptionalResourceRegistry(), resourceName, config);
}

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

/** Libellés des relations chargés en lot par le tableau (clé `resource::id`), pour éviter une requête par cellule. */
interface RelationLabels {
  labels: Map<string, string>;
  loading: boolean;
}

const RelationLabelsContext = createContext<RelationLabels | null>(null);

export const relationKey = (resource: string, id: unknown) => `${resource}::${String(id)}`;

export function RelationLabelsProvider({
  labels,
  loading,
  children,
}: RelationLabels & { children: ReactNode }) {
  const value = useMemo(() => ({ labels, loading }), [labels, loading]);
  return <RelationLabelsContext.Provider value={value}>{children}</RelationLabelsContext.Provider>;
}

/** Libellé d'un ou plusieurs enregistrements liés. */
export function RelationValue({ target, value }: { target: RelationTarget; value: unknown }) {
  const batch = useContext(RelationLabelsContext);
  const ids = (Array.isArray(value) ? value : [value]).filter(
    (id) => id !== null && id !== undefined,
  ) as Id[];
  // Hors tableau (fiche détail), les enregistrements liés sont chargés ici.
  const { data, isLoading } = useMany<Record<string, unknown>>({
    resource: target.name,
    ids,
    enabled: !batch && ids.length > 0,
  });
  if (batch ? batch.loading : isLoading) return <Spin size="small" />;
  const labels = ids.map((id) => {
    if (batch) return batch.labels.get(relationKey(target.name, id)) ?? `#${String(id)}`;
    const record = data?.find((item) => String(item[target.idField]) === String(id));
    return record ? recordLabel(target.resource, record, target.labelField) : `#${String(id)}`;
  });
  return <Typography.Text>{labels.join(', ')}</Typography.Text>;
}

export interface RelationSelectProps {
  target: RelationTarget;
  value?: Id | Id[];
  onChange?: (value: Id | Id[] | undefined) => void;
  multiple?: boolean;
  disabled?: boolean;
  id?: string;
  placeholder?: string;
  /** Filtres toujours appliqués aux choix proposés (ex. seulement les catégories actives). */
  filters?: CrudFilter[];
  sorters?: CrudSort[];
  /** Nombre de choix chargés par recherche. Défaut : 25. */
  pageSize?: number;
  allowClear?: boolean;
  size?: SelectProps['size'];
  style?: CSSProperties;
}

/** Sélection d'enregistrements liés, avec recherche côté serveur. */
export function RelationSelect({
  target,
  value,
  onChange,
  multiple,
  disabled,
  id,
  placeholder,
  filters,
  sorters,
  pageSize = 25,
  allowClear = true,
  size,
  style,
}: RelationSelectProps) {
  const t = useT();
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  // Champs cherchés : ceux marqués `searchable` dans la resource liée.
  const searchFields = Object.entries(target.resource?.fields ?? {})
    .filter(([, field]) => (field as AnyField | undefined)?.searchable)
    .map(([key]) => key);
  const list = useList<Record<string, unknown>>({
    resource: target.name,
    pagination: { current: 1, pageSize },
    search: deferredSearch || undefined,
    filters,
    sorters,
    meta: searchFields.length ? { searchFields } : undefined,
  });
  const selectedIds = (
    Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]
  ) as Id[];
  // Les valeurs sélectionnées hors de la première page sont chargées pour afficher leur libellé.
  const selected = useMany<Record<string, unknown>>({ resource: target.name, ids: selectedIds });

  const options = useMemo(() => {
    const byId = new Map<string, { value: Id; label: string }>();
    for (const record of [...(selected.data ?? []), ...(list.data?.data ?? [])]) {
      const recordId = record[target.idField] as Id;
      byId.set(String(recordId), {
        value: recordId,
        label: recordLabel(target.resource, record, target.labelField),
      });
    }
    return [...byId.values()];
  }, [list.data, selected.data, target]);

  return (
    <Select
      id={id}
      showSearch={{ filterOption: false, onSearch: setSearch }}
      allowClear={allowClear}
      size={size}
      mode={multiple ? 'multiple' : undefined}
      value={value}
      onChange={(next) => onChange?.(next ?? undefined)}
      options={options}
      loading={list.isFetching}
      disabled={disabled}
      placeholder={placeholder}
      notFoundContent={list.isFetching ? <Spin size="small" /> : t('states.emptyTitle')}
      style={{ width: '100%', ...style }}
    />
  );
}
