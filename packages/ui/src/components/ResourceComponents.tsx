import { Descriptions, Result, Skeleton } from 'antd';
import {
  type AnyField,
  type CrudFilter,
  type Id,
  pickFields,
  useFieldText,
  useList,
  useOne,
  useOptionalResourceRegistry,
  useResourceLabel,
  useT,
  filterVisibleFields,
  useFieldAccess,
} from '@bncui/core';
import { FieldValue } from '../fields/FieldValue';
import { DataTable, type DataTableProps } from './DataTable/DataTable';
import { StatCard, type StatCardProps } from './StatCard';

type Row = Record<string, unknown>;

/**
 * Tableau d'une resource avec sa barre de filtres : chaque filtre est déduit du type du champ
 * (liste, plage, période, relation, texte). Sur petit écran, cartes et filtres en tiroir.
 */
export function ResourceTable(props: DataTableProps) {
  return <DataTable filterBar {...props} />;
}

export interface ResourceDetailsProps {
  resource: string;
  /** Enregistrement à charger… */
  id?: Id;
  /** …ou déjà chargé. */
  record?: Row;
  /** Champs affichés, dans l'ordre. Défaut : ceux de `show.fields`, sinon tous. */
  fields?: string[];
  /** Colonnes sur grand écran. Une seule sur mobile. Défaut : 2. */
  columns?: number;
  bordered?: boolean;
}

/** Valeurs d'un enregistrement, présentées selon le type de chaque champ. */
export function ResourceDetails({
  resource,
  id,
  record,
  fields,
  columns = 2,
  bordered,
}: ResourceDetailsProps) {
  const t = useT();
  const text = useFieldText(resource);
  const definition = useOptionalResourceRegistry()?.get(resource);
  const loaded = useOne<Row>({ resource, id, enabled: !record && id !== undefined });
  const data = record ?? loaded.data;
  const { roles } = useFieldAccess();

  if (!record && loaded.isLoading) return <Skeleton active paragraph={{ rows: 4 }} />;
  if (!data) {
    return (
      <Result
        status="404"
        title={t('crud.notFoundTitle')}
        subTitle={loaded.error?.message ?? t('crud.notFoundSubtitle')}
      />
    );
  }
  const show = definition?.show && typeof definition.show === 'object' ? definition.show : {};
  const entries = pickFields(
    filterVisibleFields((definition?.fields ?? {}) as Record<string, AnyField>, roles, data),
    fields ?? (show as { fields?: string[] }).fields,
  );
  return (
    <Descriptions
      bordered={bordered}
      column={{ xs: 1, sm: 1, md: Math.min(columns, 2), lg: columns }}
      items={entries.map(({ key, config }) => ({
        key,
        label: text.label(key, config),
        span: config.type === 'textarea' || config.type === 'image' ? 'filled' : undefined,
        children: (
          <FieldValue
            resource={resource}
            name={key}
            config={config}
            value={data[key]}
            record={data}
          />
        ),
      }))}
    />
  );
}

export interface ResourceValueProps {
  resource: string;
  field: string;
  value: unknown;
  record?: Row;
  /** Présentation courte (cellule, carte). */
  compact?: boolean;
}

/** Une valeur affichée selon la définition du champ : tag, montant, date, relation, image… */
export function ResourceValue({ resource, field, value, record, compact }: ResourceValueProps) {
  const config = (useOptionalResourceRegistry()?.get(resource)?.fields?.[field] as
    AnyField | undefined) ?? { type: 'text' };
  const { canView } = useFieldAccess();
  if (!canView(config, record)) return null;
  return (
    <FieldValue
      resource={resource}
      name={field}
      config={config}
      value={value}
      record={record}
      compact={compact}
    />
  );
}

export interface ResourceStatProps extends Omit<StatCardProps, 'title' | 'value' | 'loading'> {
  resource: string;
  /** Défaut : le nom de la resource. */
  title?: StatCardProps['title'];
  /** Ne compte que les enregistrements qui correspondent. */
  filters?: CrudFilter[];
}

/** Nombre d'enregistrements d'une resource (total renvoyé par le data provider). */
export function ResourceStat({ resource, title, filters, ...props }: ResourceStatProps) {
  const label = useResourceLabel();
  const definition = useOptionalResourceRegistry()?.get(resource);
  const t = useT();
  const list = useList({ resource, filters, pagination: { current: 1, pageSize: 1 } });
  return (
    <StatCard
      {...props}
      title={
        title ??
        (definition
          ? label(definition)
          : t(`resources.${resource}.label`, { defaultValue: resource }))
      }
      value={list.data?.total ?? 0}
      loading={list.isLoading}
    />
  );
}
