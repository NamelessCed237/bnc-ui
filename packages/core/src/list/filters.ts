import dayjs from 'dayjs';
import type { CrudFilter } from '../data/types';
import { normalizeOptions, type AnyField } from '../fields/helpers';
import type { FilterValues } from './state';

export type FilterKind = 'select' | 'range' | 'date-range' | 'relation' | 'text';

/**
 * Filtre d'un champ : celui demandé par `filterable`, sinon déduit du type du champ.
 * `force` : filtre aussi un champ qui n'est pas marqué `filterable`.
 */
export function filterKind(config: AnyField, force = false): FilterKind | null {
  const wanted = config.filterable;
  if (!wanted && !force) return null;
  if (wanted === 'select' || wanted === 'range' || wanted === 'date-range') return wanted;
  switch (config.type) {
    case 'select':
    case 'multiselect':
    case 'tags':
    case 'boolean':
      return 'select';
    case 'number':
    case 'money':
      return 'range';
    case 'date':
    case 'datetime':
      return 'date-range';
    case 'relation':
      return 'relation';
    default:
      return 'text';
  }
}

/** Options affichées directement par antd (liste à cocher) quand elles sont connues d'avance. */
export function staticFilterOptions(
  config: AnyField,
): Array<{ value: string | number | boolean }> | null {
  if (config.type === 'boolean') return [{ value: true }, { value: false }];
  if (typeof config.options === 'function') return null;
  const options = normalizeOptions(config.options);
  return options.length ? options : null;
}

/** Filtres de l'état du tableau → filtres du data provider. */
export function toCrudFilters(
  values: FilterValues,
  definitions: Record<string, AnyField>,
): CrudFilter[] {
  return Object.entries(values).flatMap(([field, selected]): CrudFilter[] => {
    const config = definitions[field];
    if (!config || selected.length === 0) return [];
    // Une valeur présente vaut filtre, même pour un champ non marqué `filterable`.
    switch (filterKind(config, true)) {
      case 'range':
        return [{ field, operator: 'between', value: [selected[0] ?? null, selected[1] ?? null] }];
      case 'date-range': {
        const [start, end] = selected as string[];
        const withTime = config.type === 'datetime';
        return [
          {
            field,
            operator: 'between',
            value: [
              start ? (withTime ? dayjs(start).startOf('day').toISOString() : start) : null,
              end ? (withTime ? dayjs(end).endOf('day').toISOString() : end) : null,
            ],
          },
        ];
      }
      case 'text':
        return [{ field, operator: 'contains', value: selected[0] }];
      case 'select':
      case 'relation':
        return [{ field, operator: 'in', value: selected }];
      default:
        return [];
    }
  });
}

/** Une plage dont les deux bornes sont vides ne filtre rien. */
export function cleanFilterValues(values: Record<string, unknown>): FilterValues {
  const result: FilterValues = {};
  for (const [field, raw] of Object.entries(values)) {
    if (!Array.isArray(raw) || raw.length === 0) continue;
    if (raw.every((item) => item === '' || item === null || item === undefined)) continue;
    result[field] = raw.map((item) => (item === '' ? null : item)) as FilterValues[string];
  }
  return result;
}
