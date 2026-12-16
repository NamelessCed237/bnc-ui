import { useCallback, useEffect, useState } from 'react';
import { useOptionalBncConfig } from '../app/BncProvider';
import type { AnyResource } from '../core/resources/registry';
import type { BaseRecord, FieldConfig, FieldMap, FieldOption } from '../core/resources/types';
import { humanize, useResolveText, type I18nText } from '../core/text';
import { useLocale, useT } from '../i18n/I18nProvider';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyField = FieldConfig<any, any>;

export interface FieldEntry {
  key: string;
  config: AnyField;
}

/** Champs d'une map, dans l'ordre de déclaration. */
export function fieldEntries(
  fields: FieldMap<BaseRecord> | Record<string, AnyField> | undefined,
): FieldEntry[] {
  return Object.entries(fields ?? {}).flatMap(([key, config]) =>
    config ? [{ key, config: config as AnyField }] : [],
  );
}

/** Champs choisis par nom, dans l'ordre demandé (les noms inconnus sont ignorés). */
export function pickFields(
  fields: Record<string, AnyField> | undefined,
  names: string[] | undefined,
  filter: (entry: FieldEntry) => boolean = () => true,
): FieldEntry[] {
  const all = fieldEntries(fields);
  if (!names) return all.filter(filter);
  return names.flatMap((name) => {
    const config = fields?.[name];
    return config ? [{ key: name, config }] : [];
  });
}

export function normalizeOptions(options: AnyField['options']): FieldOption[] {
  if (!Array.isArray(options)) return [];
  return options.map((option) => (typeof option === 'object' ? option : { value: option }));
}

/** Options d'un champ, chargées si elles sont asynchrones. */
export function useFieldOptions(config: AnyField): { options: FieldOption[]; loading: boolean } {
  const source = config.options;
  const [loaded, setLoaded] = useState<{ source: unknown; options: FieldOption[] } | null>(null);

  useEffect(() => {
    if (typeof source !== 'function') return;
    let cancelled = false;
    source().then(
      (options) => !cancelled && setLoaded({ source, options }),
      () => !cancelled && setLoaded({ source, options: [] }),
    );
    return () => {
      cancelled = true;
    };
  }, [source]);

  if (typeof source !== 'function') return { options: normalizeOptions(source), loading: false };
  return loaded?.source === source
    ? { options: loaded.options, loading: false }
    : { options: [], loading: true };
}

/** Textes d'un champ : libellé, options, aide. Clés `resources.<resource>.fields.<champ>`… */
export function useFieldText(resourceName: string | undefined) {
  const t = useT();
  const resolve = useResolveText();
  const base = resourceName ? `resources.${resourceName}` : undefined;

  const label = useCallback(
    (key: string, config?: { label?: I18nText }) =>
      config?.label !== undefined
        ? resolve(config.label)
        : base
          ? t(`${base}.fields.${key}`, { defaultValue: humanize(key) })
          : humanize(key),
    [t, resolve, base],
  );

  const option = useCallback(
    (key: string, option: FieldOption) => {
      if (option.label !== undefined) return resolve(option.label);
      const fallback = humanize(String(option.value));
      return base
        ? t(`${base}.options.${key}.${String(option.value)}`, { defaultValue: fallback })
        : fallback;
    },
    [t, resolve, base],
  );

  const optional = useCallback(
    (text: I18nText | undefined) => (text === undefined ? undefined : resolve(text)),
    [resolve],
  );

  return { label, option, optional };
}

/** Formats de nombres, montants et dates dans la langue courante. */
export function useFormatters() {
  const { locale } = useLocale();
  const config = useOptionalBncConfig();
  const defaultCurrency = config?.formats?.currency ?? 'EUR';

  return {
    number: (value: number) => new Intl.NumberFormat(locale).format(value),
    money: (value: number, currency = defaultCurrency) =>
      new Intl.NumberFormat(locale, { style: 'currency', currency }).format(value),
    currencySymbol: (currency = defaultCurrency) =>
      new Intl.NumberFormat(locale, { style: 'currency', currency })
        .formatToParts(0)
        .find((part) => part.type === 'currency')?.value ?? currency,
    date: (value: string | number | Date) =>
      new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(value)),
    datetime: (value: string | number | Date) =>
      new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
        new Date(value),
      ),
  };
}

/** Titre lisible d'un enregistrement : `recordTitle`, sinon name/title/label, sinon #id. */
export function recordLabel(
  resource: AnyResource | undefined,
  record: Record<string, unknown> | undefined,
  labelField?: string,
): string {
  if (!record) return '';
  if (labelField && record[labelField] !== undefined) return String(record[labelField]);
  if (resource?.recordTitle) return resource.recordTitle(record);
  for (const key of ['name', 'title', 'label']) {
    if (typeof record[key] === 'string' && record[key]) return record[key];
  }
  const id = record[resource?.idField ?? 'id'];
  return id === undefined ? '' : `#${String(id)}`;
}

/** Valeur vide pour l'affichage. */
export function isEmpty(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    value === '' ||
    (Array.isArray(value) && value.length === 0)
  );
}
