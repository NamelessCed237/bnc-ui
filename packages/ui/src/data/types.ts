import type { Id } from '../core/resources/types';

export type { Id };

/** Opérateurs de filtre (sous-ensemble de ceux de Refine, mêmes noms). */
export type FilterOperator =
  | 'eq'
  | 'ne'
  | 'lt'
  | 'gt'
  | 'lte'
  | 'gte'
  | 'in'
  | 'nin'
  | 'contains'
  | 'between'
  | 'null'
  | 'nnull';

export interface CrudFilter {
  field: string;
  operator: FilterOperator;
  value?: unknown;
}

export interface CrudSort {
  field: string;
  order: 'asc' | 'desc';
}

export interface Pagination {
  /** Page courante, à partir de 1. */
  current: number;
  pageSize: number;
}

export type Meta = Record<string, unknown>;

export interface GetListParams {
  resource: string;
  pagination?: Pagination;
  sorters?: CrudSort[];
  filters?: CrudFilter[];
  /** Recherche plein texte (paramètre `q` en REST). */
  search?: string;
  meta?: Meta;
}

export interface GetListResult<T> {
  data: T[];
  total: number;
}

/**
 * Accès aux données d'un backend. Même forme que le DataProvider de Refine :
 * un provider Refine se branche avec `fromRefineDataProvider()`.
 */
export interface DataProvider {
  getList<T = unknown>(params: GetListParams): Promise<GetListResult<T>>;
  getOne<T = unknown>(params: { resource: string; id: Id; meta?: Meta }): Promise<{ data: T }>;
  /** Optionnel : à défaut, un `getOne` par identifiant. */
  getMany?<T = unknown>(params: {
    resource: string;
    ids: Id[];
    meta?: Meta;
  }): Promise<{
    data: T[];
  }>;
  create<T = unknown>(params: {
    resource: string;
    variables: Record<string, unknown>;
    meta?: Meta;
  }): Promise<{ data: T }>;
  update<T = unknown>(params: {
    resource: string;
    id: Id;
    variables: Record<string, unknown>;
    meta?: Meta;
  }): Promise<{ data: T }>;
  deleteOne<T = unknown>(params: { resource: string; id: Id; meta?: Meta }): Promise<{ data: T }>;
  /** Optionnel : à défaut, un `update` par identifiant. */
  updateMany?(params: {
    resource: string;
    ids: Id[];
    variables: Record<string, unknown>;
    meta?: Meta;
  }): Promise<unknown>;
  /** Optionnel : à défaut, un `deleteOne` par identifiant. */
  deleteMany?(params: { resource: string; ids: Id[]; meta?: Meta }): Promise<unknown>;
  /** Envoi de fichier pour les champs `upload` et `image`. À défaut, le fichier est encodé en data URL. */
  upload?(params: { file: File; resource?: string }): Promise<{ url: string }>;
  custom?<T = unknown>(params: {
    url: string;
    method: 'get' | 'post' | 'put' | 'patch' | 'delete';
    body?: unknown;
    query?: Record<string, unknown>;
    headers?: Record<string, string>;
  }): Promise<{ data: T }>;
}

/** Erreur renvoyée par un provider. `errors` porte les erreurs de validation par champ. */
export class HttpError extends Error {
  readonly status: number;
  readonly errors?: Record<string, string | string[]>;
  readonly body?: unknown;

  constructor(
    message: string,
    status: number,
    options: { errors?: Record<string, string | string[]>; body?: unknown } = {},
  ) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.errors = options.errors;
    this.body = options.body;
  }
}

export function isHttpError(error: unknown): error is HttpError {
  return (
    error instanceof HttpError ||
    (typeof error === 'object' && error !== null && 'status' in error && 'message' in error)
  );
}
