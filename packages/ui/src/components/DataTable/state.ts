import { useCallback, useState } from 'react';
import type { CrudSort } from '../../data/types';
import { useOptionalRouterAdapter } from '../../router/RouterContext';

export type FilterValues = Record<string, Array<string | number | boolean>>;

export interface TableState {
  current: number;
  pageSize: number;
  sort?: CrudSort;
  filters: FilterValues;
  search: string;
}

const FILTER_PREFIX = 'f_';

export function parseTableState(search: string, defaults: TableState): TableState {
  const params = new URLSearchParams(search);
  const filters: FilterValues = {};
  for (const [key, value] of params) {
    if (!key.startsWith(FILTER_PREFIX)) continue;
    try {
      const parsed = JSON.parse(value) as unknown;
      if (Array.isArray(parsed))
        filters[key.slice(FILTER_PREFIX.length)] = parsed as FilterValues[string];
    } catch {
      // Paramètre invalide : ignoré.
    }
  }
  const [field, order] = (params.get('sort') ?? '').split(':');
  const hasFilters = [...params.keys()].some((key) => key.startsWith(FILTER_PREFIX));
  return {
    current: Math.max(1, Number(params.get('page')) || defaults.current),
    pageSize: Math.max(1, Number(params.get('size')) || defaults.pageSize),
    sort:
      field && (order === 'asc' || order === 'desc')
        ? { field, order }
        : params.has('sort')
          ? undefined
          : defaults.sort,
    filters: hasFilters ? filters : defaults.filters,
    search: params.get('q') ?? defaults.search,
  };
}

export function serializeTableState(state: TableState, defaults: TableState, base: string): string {
  const params = new URLSearchParams(base);
  for (const key of [...params.keys()]) {
    if (key.startsWith(FILTER_PREFIX) || ['page', 'size', 'sort', 'q'].includes(key))
      params.delete(key);
  }
  if (state.current !== 1) params.set('page', String(state.current));
  if (state.pageSize !== defaults.pageSize) params.set('size', String(state.pageSize));
  const sort = state.sort ? `${state.sort.field}:${state.sort.order}` : '';
  const defaultSort = defaults.sort ? `${defaults.sort.field}:${defaults.sort.order}` : '';
  // `sort=` vide : l'utilisateur a retiré le tri par défaut.
  if (sort !== defaultSort) params.set('sort', sort);
  if (state.search) params.set('q', state.search);
  for (const [field, values] of Object.entries(state.filters)) {
    if (values.length) params.set(`${FILTER_PREFIX}${field}`, JSON.stringify(values));
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

/** État du tableau (page, tri, filtres, recherche), dans l'URL ou en mémoire. */
export function useTableState(defaults: TableState, syncWithUrl: boolean) {
  const router = useOptionalRouterAdapter();
  const urlSync = syncWithUrl && router !== null;
  const [local, setLocal] = useState(defaults);
  // Les hooks du routeur sont appelés seulement s'il existe : la présence du routeur ne change pas en cours de vie.
  const location = router?.useLocation();
  const navigate = router?.useNavigate();

  const state = urlSync && location ? parseTableState(location.search, defaults) : local;

  const setState = useCallback(
    (next: TableState) => {
      if (urlSync && location && navigate) {
        navigate(`${location.pathname}${serializeTableState(next, defaults, location.search)}`, {
          replace: true,
          state: location.state,
        });
      } else {
        setLocal(next);
      }
    },
    [urlSync, location, navigate, defaults],
  );

  return [state, setState] as const;
}
