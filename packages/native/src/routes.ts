import type { Id } from '@bncui/core';

/**
 * Routes mobiles d'une resource, par son nom (fichiers `app/(app)/[resource]/…`) :
 * `/products`, `/products/create`, `/products/12`, `/products/12/edit`.
 */
export function nativePath(
  name: string,
  action: 'list' | 'create' | 'show' | 'edit',
  id?: Id,
): string {
  const base = `/${name}`;
  const encoded = id === undefined ? '' : encodeURIComponent(String(id));
  switch (action) {
    case 'list':
      return base;
    case 'create':
      return `${base}/create`;
    case 'show':
      return `${base}/${encoded}`;
    case 'edit':
      return `${base}/${encoded}/edit`;
  }
}

/** Ajoute une chaîne de requête (`?categoryId=3`) à un chemin. */
export function withQuery(path: string, query: Record<string, unknown>): string {
  const entries = Object.entries(query).filter(
    ([, value]) => value !== undefined && value !== null,
  );
  if (!entries.length) return path;
  return `${path}?${entries.map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`).join('&')}`;
}

/** Valeur d'un paramètre de route : nombre si c'en est un (ids numériques), booléen, sinon texte. */
export function parseParam(value: string): string | number | boolean {
  if (value === 'true' || value === 'false') return value === 'true';
  return value !== '' && /^-?\d+(\.\d+)?$/.test(value) ? Number(value) : value;
}
