import { useCallback, useMemo } from 'react';
import { evaluateRule } from '../access/AccessContext';
import { useOptionalAuth } from '../auth/AuthContext';
import type { AccessRule, BaseRecord, FieldAccess } from '../resources/types';
import type { AnyField } from './helpers';

function rules<T>(access: FieldAccess<T> | undefined): {
  view?: AccessRule<T>;
  edit?: AccessRule<T>;
} {
  if (access === undefined) return {};
  if (Array.isArray(access) || typeof access === 'function') return { view: access };
  return { view: access.view, edit: access.edit ?? access.view };
}

/** Le champ est-il visible pour ces rôles ? Sans règle : oui. */
export function canViewField(config: AnyField, roles: string[], record?: BaseRecord): boolean {
  return evaluateRule(rules(config.access).view, roles, record);
}

/** Le champ est-il modifiable pour ces rôles ? Il faut aussi pouvoir le voir. */
export function canEditField(config: AnyField, roles: string[], record?: BaseRecord): boolean {
  const { view, edit } = rules(config.access);
  return evaluateRule(view, roles, record) && evaluateRule(edit, roles, record);
}

/** Retire d'une liste de définitions les champs que ces rôles ne voient pas. */
export function filterVisibleFields(
  definitions: Record<string, AnyField>,
  roles: string[],
  record?: BaseRecord,
): Record<string, AnyField> {
  return Object.fromEntries(
    Object.entries(definitions).filter(
      ([, config]) => !config || canViewField(config, roles, record),
    ),
  );
}

/** Rôles de l'utilisateur connecté, ou aucun hors de l'application (composants utilisés seuls). */
function useRoles(): string[] {
  return useOptionalAuth()?.roles ?? NO_ROLES;
}
const NO_ROLES: string[] = [];

/** Droits de l'utilisateur sur les champs : \`canView(config)\`, \`canEdit(config, record)\`. */
export function useFieldAccess() {
  const roles = useRoles();
  const canView = useCallback(
    (config: AnyField, record?: BaseRecord) => canViewField(config, roles, record),
    [roles],
  );
  const canEdit = useCallback(
    (config: AnyField, record?: BaseRecord) => canEditField(config, roles, record),
    [roles],
  );
  return { roles, canView, canEdit };
}

/**
 * Définitions réduites aux champs visibles par l'utilisateur.
 * Sans règle \`access\` sur les champs, renvoie les définitions telles quelles.
 */
export function useVisibleFields(
  definitions: Record<string, AnyField>,
  record?: BaseRecord,
): Record<string, AnyField> {
  const roles = useRoles();
  return useMemo(
    () =>
      Object.values(definitions).some((config) => config?.access !== undefined)
        ? filterVisibleFields(definitions, roles, record)
        : definitions,
    [definitions, roles, record],
  );
}
