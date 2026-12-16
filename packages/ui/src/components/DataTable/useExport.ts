import { App } from 'antd';
import { useState } from 'react';
import { useOptionalResourceRegistry } from '../../core/resources/RegistryContext';
import type { Id } from '../../core/resources/types';
import { fetchMany, useProviderResolver } from '../../data/hooks';
import type { CrudFilter, CrudSort } from '../../data/types';
import {
  normalizeOptions,
  recordLabel,
  useFieldText,
  useFormatters,
  type AnyField,
} from '../../fields/helpers';
import { resolveRelationTarget } from '../../fields/relations';
import { useLocale, useT } from '../../i18n/I18nProvider';
import { csvSeparator, downloadBlob, toCsv, toXlsx, type Cell } from '../../utils/export';

const MAX_ROWS = 10_000;

export interface ExportColumn {
  field: string;
  title: string;
  config: AnyField;
}

/** Export de toute la liste filtrée (pas seulement la page affichée). */
export function useExport({
  resource,
  dataProviderName,
  columns,
  filters,
  sorters,
  search,
}: {
  resource: string;
  dataProviderName?: string;
  columns: ExportColumn[];
  filters: CrudFilter[];
  sorters: CrudSort[];
  search?: string;
}) {
  const resolveProvider = useProviderResolver();
  const registry = useOptionalResourceRegistry();
  const text = useFieldText(resource);
  const format = useFormatters();
  const { locale } = useLocale();
  const t = useT();
  const { message } = App.useApp();
  const [exporting, setExporting] = useState(false);

  const run = async (kind: 'csv' | 'xlsx') => {
    setExporting(true);
    try {
      const { provider } = resolveProvider(resource, dataProviderName);
      const { data } = await provider.getList<Record<string, unknown>>({
        resource,
        filters,
        sorters,
        search,
        pagination: { current: 1, pageSize: MAX_ROWS },
      });

      // Libellés des relations, chargés en une requête par resource liée.
      const relationLabels = new Map<string, Map<string, string>>();
      for (const column of columns) {
        const target = resolveRelationTarget(registry, resource, column.config);
        if (!target) continue;
        const ids = [
          ...new Set(
            data
              .flatMap((row) => [row[column.field]].flat())
              .filter((id) => id !== null && id !== undefined),
          ),
        ] as Id[];
        const { provider: targetProvider } = resolveProvider(
          target.name,
          target.resource?.dataProvider,
        );
        const records = await fetchMany<Record<string, unknown>>(targetProvider, target.name, ids);
        relationLabels.set(
          column.field,
          new Map(
            records.map((record) => [
              String(record[target.idField]),
              recordLabel(target.resource, record, target.labelField),
            ]),
          ),
        );
      }

      const cell = (column: ExportColumn, value: unknown): Cell => {
        if (value === null || value === undefined) return '';
        const { config } = column;
        const values = Array.isArray(value) ? value : [value];
        switch (config.type) {
          case 'number':
          case 'money':
            return typeof value === 'number' ? value : Number(value);
          case 'boolean':
            return t(value ? 'common.yes' : 'common.no');
          case 'date':
            return format.date(value as string);
          case 'datetime':
            return format.datetime(value as string);
          case 'select':
          case 'multiselect':
          case 'tags': {
            const options = normalizeOptions(config.options);
            return values
              .map((item) =>
                text.option(
                  column.field,
                  options.find((option) => String(option.value) === String(item)) ?? {
                    value: item as string,
                  },
                ),
              )
              .join(', ');
          }
          case 'relation':
            return values
              .map((id) => relationLabels.get(column.field)?.get(String(id)) ?? String(id))
              .join(', ');
          case 'password':
            return '';
          default:
            return Array.isArray(value)
              ? value.join(', ')
              : typeof value === 'object'
                ? JSON.stringify(value)
                : String(value);
        }
      };

      const rows: Cell[][] = [
        columns.map((column) => column.title),
        ...data.map((row) => columns.map((column) => cell(column, row[column.field]))),
      ];
      const date = new Date().toISOString().slice(0, 10);
      if (kind === 'csv')
        downloadBlob(toCsv(rows, csvSeparator(locale)), `${resource}-${date}.csv`);
      else downloadBlob(toXlsx(rows, resource), `${resource}-${date}.xlsx`);
      message.success(t('crud.notifications.exported', { count: data.length }));
    } catch (error) {
      message.error(error instanceof Error ? error.message : t('states.errorTitle'));
    } finally {
      setExporting(false);
    }
  };

  return { exporting, run };
}
