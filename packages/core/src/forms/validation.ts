import type { TranslateFn } from '../i18n/I18nProvider';
import type { AnyField } from '../fields/helpers';
import type { FieldRule, StandardSchema } from '../resources/types';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_PATTERN = /^[a-z][a-z0-9+.-]*:\/\/[^\s]+$/i;

function isBlank(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    (typeof value === 'string' && value.trim() === '') ||
    (Array.isArray(value) && value.length === 0)
  );
}

function sizeOf(value: unknown): number | null {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' || Array.isArray(value)) return value.length;
  return null;
}

function typeError(type: FieldRule['type'], value: unknown): boolean {
  switch (type) {
    case 'email':
      return typeof value !== 'string' || !EMAIL.test(value);
    case 'url':
      return typeof value !== 'string' || !URL_PATTERN.test(value);
    case 'number':
    case 'float':
      return typeof value !== 'number' || Number.isNaN(value);
    case 'integer':
      return !Number.isInteger(value);
    case 'boolean':
      return typeof value !== 'boolean';
    case 'array':
      return !Array.isArray(value);
    case 'string':
      return typeof value !== 'string';
    case 'date':
      return (
        !(value instanceof Date || typeof value === 'string' || typeof value === 'number') ||
        Number.isNaN(new Date(value).getTime())
      );
    default:
      return false;
  }
}

/** Règles d'un champ : celles de son type (required, email, url), puis les siennes. */
export function fieldRules(config: AnyField): FieldRule[] {
  const rules: FieldRule[] = [];
  if (config.required) rules.push({ required: true });
  if (config.type === 'email') rules.push({ type: 'email' });
  if (config.type === 'url') rules.push({ type: 'url' });
  if (config.type === 'date' || config.type === 'datetime') rules.push({ type: 'date' });
  return [...rules, ...(config.rules ?? [])];
}

/**
 * Valide une valeur selon les règles du champ (mêmes règles que le web : required, type,
 * pattern, min, max, len, whitespace, validator). Renvoie le premier message d'erreur, ou null.
 */
export async function validateField(
  config: AnyField,
  value: unknown,
  label: string,
  t: TranslateFn,
): Promise<string | null> {
  for (const rule of fieldRules(config)) {
    const message = (key: string, values: Record<string, unknown> = {}) =>
      rule.message ?? t(`validation.${key}`, { field: label, ...values });
    if (rule.required && (isBlank(value) || (rule.whitespace && String(value).trim() === ''))) {
      return message('required');
    }
    if (rule.validator) {
      try {
        await rule.validator(rule, value);
      } catch (error) {
        return error instanceof Error ? error.message : String(error);
      }
      continue;
    }
    // Les autres règles ne portent que sur une valeur saisie.
    if (isBlank(value)) continue;
    if (rule.whitespace && typeof value === 'string' && value.trim() === '') {
      return message('required');
    }
    if (rule.type && typeError(rule.type, value))
      return message(rule.type === 'email' || rule.type === 'url' ? rule.type : 'type');
    if (rule.pattern && !(typeof value === 'string' && rule.pattern.test(value))) {
      return message('pattern');
    }
    const size = sizeOf(value);
    if (size !== null) {
      const unit = typeof value === 'number' ? 'value' : 'length';
      if (rule.len !== undefined && size !== rule.len)
        return message(`len_${unit}`, { len: rule.len });
      if (rule.min !== undefined && size < rule.min)
        return message(`min_${unit}`, { min: rule.min });
      if (rule.max !== undefined && size > rule.max)
        return message(`max_${unit}`, { max: rule.max });
    }
  }
  return null;
}

/** Erreurs d'un schéma Standard Schema (zod, valibot…), par champ. null si les valeurs sont valides. */
export async function schemaErrors(
  schema: StandardSchema,
  values: Record<string, unknown>,
): Promise<Record<string, string[]> | null> {
  const result = await schema['~standard'].validate(values);
  if (!result.issues) return null;
  const errors: Record<string, string[]> = {};
  for (const issue of result.issues) {
    const head = issue.path?.[0];
    const name = String(typeof head === 'object' && head !== null ? head.key : (head ?? ''));
    (errors[name] ??= []).push(issue.message);
  }
  return errors;
}
