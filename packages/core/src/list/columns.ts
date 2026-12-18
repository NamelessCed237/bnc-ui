import { useCallback, useMemo, useState } from 'react';
import { useOptionalBncConfig } from '../config';
import { defaultStorage, readStorage, writeStorage } from '../storage';

/** Clé de stockage des colonnes masquées par l'utilisateur pour une liste. */
export const columnStorageKey = (list: string) => `bnc-columns:${list}`;

export interface ColumnVisibility {
  /** Colonnes affichées, dans l'ordre d'origine. */
  visible: string[];
  /** Colonnes masquées par l'utilisateur (ou par défaut). */
  hidden: string[];
  isVisible: (column: string) => boolean;
  /** Affiche ou masque une colonne. La dernière colonne visible ne peut pas être masquée. */
  toggle: (column: string, visible: boolean) => void;
  /** Revient aux colonnes par défaut. */
  reset: () => void;
}

/**
 * Colonnes choisies par l'utilisateur, mémorisées sur l'appareil (localStorage sur le web,
 * stockage de l'app sur mobile).
 *
 * @param list Identifiant de la liste, en général le nom de la resource.
 * @param columns Colonnes que l'utilisateur a le droit de voir, dans l'ordre.
 * @param defaultHidden Colonnes masquées au départ.
 * @param persist false : choix gardé seulement le temps de la page.
 */
export function useColumnVisibility(
  list: string,
  columns: string[],
  defaultHidden: string[] = [],
  persist = true,
): ColumnVisibility {
  const configured = useOptionalBncConfig()?.storage;
  const storage = useMemo(() => configured ?? defaultStorage(), [configured]);
  const key = columnStorageKey(list);

  const [hiddenSet, setHiddenSet] = useState<Set<string> | null>(() => {
    if (!persist) return null;
    try {
      const raw = readStorage(storage, key);
      return raw ? new Set(JSON.parse(raw) as string[]) : null;
    } catch {
      return null;
    }
  });
  const defaultKey = defaultHidden.join('\u0000');
  const hidden = useMemo(
    () => hiddenSet ?? new Set(defaultKey ? defaultKey.split('\u0000') : []),
    [hiddenSet, defaultKey],
  );

  const visible = columns.filter((column) => !hidden.has(column));
  // Un choix enregistré ne doit jamais laisser le tableau vide (colonnes renommées entre-temps).
  const shown = visible.length ? visible : columns;

  const save = useCallback(
    (next: Set<string> | null) => {
      setHiddenSet(next);
      if (!persist) return;
      if (next === null) {
        try {
          storage.removeItem?.(key);
        } catch {
          // stockage indisponible
        }
      } else {
        writeStorage(storage, key, JSON.stringify([...next]));
      }
    },
    [key, persist, storage],
  );

  const toggle = useCallback(
    (column: string, show: boolean) => {
      const next = new Set(hidden);
      if (show) next.delete(column);
      else {
        if (shown.length <= 1 && shown.includes(column)) return;
        next.add(column);
      }
      save(next);
    },
    [hidden, save, shown],
  );

  return {
    visible: shown,
    hidden: columns.filter((column) => !shown.includes(column)),
    isVisible: (column) => shown.includes(column),
    toggle,
    reset: () => save(null),
  };
}
