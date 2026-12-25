import {
  type CrudFilter,
  useList,
  useOptionalResourceRegistry,
  useResourceLabel,
  useT,
} from '@bncui/core';
import { StatCard, type StatCardProps } from './StatCard';

export interface ResourceStatProps extends Omit<StatCardProps, 'title' | 'value' | 'loading'> {
  resource: string;
  /** Défaut : le nom de la resource. */
  title?: StatCardProps['title'];
  /** Ne compte que les enregistrements qui correspondent. */
  filters?: CrudFilter[];
}

/** Nombre d'enregistrements d'une resource (total renvoyé par le data provider). */
export function ResourceStat({ resource, title, filters, ...props }: ResourceStatProps) {
  const t = useT();
  const label = useResourceLabel();
  const definition = useOptionalResourceRegistry()?.get(resource);
  const list = useList({ resource, filters, pagination: { current: 1, pageSize: 1 } });
  const failed = list.isError && !list.data;
  return (
    <StatCard
      {...props}
      title={
        title ??
        (definition
          ? label(definition)
          : t(`resources.${resource}.label`, { defaultValue: resource }))
      }
      // Un échec ne doit pas passer pour « 0 enregistrement ».
      value={failed ? '—' : (list.data?.total ?? 0)}
      formatter={failed ? undefined : props.formatter}
      loading={list.isLoading}
    />
  );
}
