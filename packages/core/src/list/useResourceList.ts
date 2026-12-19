import { useCallback, useState } from 'react';
import { useList } from '../data/hooks';
import type { CrudFilter, CrudSort } from '../data/types';
import { useVisibleFields } from '../fields/access';
import { pickFields, useFieldText, type AnyField, type FieldEntry } from '../fields/helpers';
import { useT } from '../i18n/I18nProvider';
import type { AnyResource } from '../resources/registry';
import type { ColumnConfig, ListConfig } from '../resources/types';
import { useResolveText } from '../text';
import { useColumnVisibility } from './columns';
import { filterKind, toCrudFilters, type FilterKind } from './filters';
import type { FilterValues } from './state';

type Row = Record<string, unknown>;

/** Types masqués des colonnes par défaut. */
export const HIDDEN_COLUMN_TYPES = new Set(['textarea', 'password']);

/** Colonnes par défaut : les champs listés, sauf textes longs et mots de passe (8 au plus). */
export function defaultColumns(definitions: Record<string, AnyField>): string[] {
  return pickFields(
    definitions,
    undefined,
    ({ config }) => config.listed !== false && !HIDDEN_COLUMN_TYPES.has(config.type),
  )
    .map((entry) => entry.key)
    .slice(0, 8);
}

export interface UseResourceListOptions {
  resource: AnyResource;
  /** Filtres toujours appliqués (ex. les factures d'une commande). */
  permanentFilters?: CrudFilter[];
  /** Taille d'une page. Défaut : `list.pageSize`, sinon 20. */
  pageSize?: number;
  /** Colonnes retirées (ex. la clé vers le parent dans une fiche). */
  hiddenColumns?: string[];
}

export interface ColumnEntry extends FieldEntry {
  title: string;
  column: ColumnConfig<Row>;
}

/**
 * Liste d'une resource sans interface, pour les écrans qui chargent par pages successives
 * (mobile) : recherche, filtres déduits des types, tri, colonnes permises et choisies.
 */
export function useResourceList({
  resource,
  permanentFilters,
  pageSize,
  hiddenColumns,
}: UseResourceListOptions) {
  const t = useT();
  const resolve = useResolveText();
  const text = useFieldText(resource.name);
  const listConfig: ListConfig<Row> =
    resource.list && typeof resource.list === 'object' ? (resource.list as ListConfig<Row>) : {};
  const all = (resource.fields ?? {}) as Record<string, AnyField>;
  const definitions = useVisibleFields(all);
  const step = pageSize ?? listConfig.pageSize ?? 20;

  const [search, setSearchState] = useState('');
  const [filters, setFiltersState] = useState<FilterValues>({});
  const [sort, setSortState] = useState<CrudSort | undefined>(listConfig.defaultSort);
  const [size, setSize] = useState(step);

  // Colonnes permises (déclarées, non retirées, autorisées), puis choisies par l'utilisateur.
  const allowed = (listConfig.columns ?? defaultColumns(definitions))
    .map((column) => (typeof column === 'string' ? { field: column } : column) as ColumnConfig<Row>)
    .filter(
      (column) =>
        !hiddenColumns?.includes(column.field) &&
        (!(column.field in all) || column.field in definitions),
    );
  const visibility = useColumnVisibility(
    resource.name,
    allowed.map((column) => column.field),
    allowed.filter((column) => column.defaultHidden).map((column) => column.field),
    listConfig.columnSettings ?? true,
  );
  const toEntry = (column: ColumnConfig<Row>): ColumnEntry => {
    const config = definitions[column.field] ?? ({ type: 'text' } as AnyField);
    return {
      key: column.field,
      config,
      column,
      title: column.title !== undefined ? resolve(column.title) : text.label(column.field, config),
    };
  };
  const allowedColumns = allowed.map(toEntry);
  const columns = allowedColumns.filter((entry) => visibility.isVisible(entry.key));

  const searchFields = Object.entries(definitions)
    .filter(([, config]) => config?.searchable)
    .map(([key]) => key);
  const filterEntries = Object.entries(definitions).flatMap(([key, config]) => {
    const kind = config ? filterKind(config) : null;
    return kind
      ? [
          { key, config, kind, label: text.label(key, config) } as FieldEntry & {
            kind: FilterKind;
            label: string;
          },
        ]
      : [];
  });
  const sortOptions = Object.entries(definitions)
    .filter(([, config]) => config?.sortable)
    .map(([key, config]) => ({ field: key, label: text.label(key, config) }));

  const crudFilters = [
    ...(permanentFilters ?? listConfig.permanentFilters ?? []),
    ...toCrudFilters(filters, definitions),
  ];
  const list = useList<Row>({
    resource: resource.name,
    pagination: { current: 1, pageSize: size },
    sorters: sort && sort.field in definitions ? [sort] : [],
    filters: crudFilters,
    search: search || undefined,
    meta: searchFields.length ? { searchFields } : undefined,
  });
  const rows = list.data?.data ?? [];
  const total = list.data?.total ?? 0;

  const reset = useCallback(() => setSize(step), [step]);
  const setSearch = useCallback(
    (value: string) => {
      setSearchState(value.trim());
      reset();
    },
    [reset],
  );
  const setFilters = useCallback(
    (value: FilterValues) => {
      setFiltersState(value);
      reset();
    },
    [reset],
  );
  const setSort = useCallback(
    (value: CrudSort | undefined) => {
      setSortState(value);
      reset();
    },
    [reset],
  );

  return {
    definitions,
    columns,
    allowedColumns,
    columnVisibility: visibility,
    searchFields,
    filterEntries,
    sortOptions,
    search,
    setSearch,
    filters,
    setFilters,
    activeFilters: Object.keys(filters).length,
    sort,
    setSort,
    list,
    rows,
    total,
    hasMore: rows.length < total,
    loadMore: () => {
      if (!list.isFetching && rows.length < total) setSize(size + step);
    },
    refresh: () => list.refetch(),
    emptyText:
      Object.keys(filters).length || search
        ? t('crud.table.noResults')
        : t('states.emptyDescription'),
  };
}

export type ResourceListState = ReturnType<typeof useResourceList>;
