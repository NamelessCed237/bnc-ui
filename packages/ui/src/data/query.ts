import type { CrudFilter, CrudSort, GetListParams, GetListResult } from './types';

// Moteur de requête en mémoire : filtres, recherche, tri et pagination.
// Utilisé par `memoryDataProvider` (tests, prototypes, faux backends).

type Row = Record<string, unknown>;

function compare(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === undefined || a === null) return -1;
  if (b === undefined || b === null) return 1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}

function same(a: unknown, b: unknown): boolean {
  // Les valeurs venant d'une URL sont des chaînes : '3' doit trouver 3, 'true' doit trouver true.
  return a === b || String(a) === String(b);
}

function matchFilter(row: Row, filter: CrudFilter): boolean {
  const value = row[filter.field];
  const target = filter.value;
  switch (filter.operator) {
    case 'eq':
      return Array.isArray(value) ? value.some((item) => same(item, target)) : same(value, target);
    case 'ne':
      return !same(value, target);
    case 'lt':
      return compare(value, target) < 0;
    case 'gt':
      return compare(value, target) > 0;
    case 'lte':
      return compare(value, target) <= 0;
    case 'gte':
      return compare(value, target) >= 0;
    case 'in': {
      const list = Array.isArray(target) ? target : [target];
      if (Array.isArray(value)) return value.some((item) => list.some((t) => same(item, t)));
      return list.some((t) => same(value, t));
    }
    case 'nin': {
      const list = Array.isArray(target) ? target : [target];
      return !list.some((t) => same(value, t));
    }
    case 'contains':
      return String(value ?? '')
        .toLocaleLowerCase()
        .includes(String(target ?? '').toLocaleLowerCase());
    case 'between': {
      const [min, max] = Array.isArray(target) ? target : [];
      return (
        (min === undefined || min === null || compare(value, min) >= 0) &&
        (max === undefined || max === null || compare(value, max) <= 0)
      );
    }
    case 'null':
      return value === null || value === undefined;
    case 'nnull':
      return value !== null && value !== undefined;
  }
}

function matchSearch(row: Row, search: string, fields?: string[]): boolean {
  const needle = search.toLocaleLowerCase();
  const values = fields ? fields.map((field) => row[field]) : Object.values(row);
  return values.some(
    (value) =>
      (typeof value === 'string' || typeof value === 'number') &&
      String(value).toLocaleLowerCase().includes(needle),
  );
}

function sortRows(rows: Row[], sorters: CrudSort[]): Row[] {
  if (sorters.length === 0) return rows;
  return [...rows].sort((a, b) => {
    for (const sorter of sorters) {
      const result = compare(a[sorter.field], b[sorter.field]);
      if (result !== 0) return sorter.order === 'desc' ? -result : result;
    }
    return 0;
  });
}

/** Applique une requête `getList` à un tableau d'enregistrements. */
export function applyListQuery<T>(
  rows: T[],
  params: Omit<GetListParams, 'resource'>,
): GetListResult<T> {
  const searchFields = params.meta?.searchFields as string[] | undefined;
  let result = rows as Row[];
  for (const filter of params.filters ?? []) {
    result = result.filter((row) => matchFilter(row, filter));
  }
  if (params.search) {
    const search = params.search;
    result = result.filter((row) => matchSearch(row, search, searchFields));
  }
  result = sortRows(result, params.sorters ?? []);
  const total = result.length;
  if (params.pagination) {
    const { current, pageSize } = params.pagination;
    result = result.slice((current - 1) * pageSize, current * pageSize);
  }
  return { data: result as T[], total };
}
