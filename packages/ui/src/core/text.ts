import { useCallback } from 'react';
import { useLocale, useT } from '../i18n/I18nProvider';

/**
 * Texte affichable : clé de traduction, texte littéral, ou valeur par langue
 * (`{ fr: 'Produits', en: 'Products' }`).
 */
export type I18nText = string | Record<string, string>;

/** Transforme 'product-categories' en 'Product categories'. */
export function humanize(name: string): string {
  const spaced = name.replace(/[-_]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1).toLowerCase();
}

/** Résout un I18nText dans la langue courante. */
export function useResolveText() {
  const t = useT();
  const { locale } = useLocale();
  return useCallback(
    (text: I18nText | undefined, fallbackKey?: string, fallbackText = ''): string => {
      if (text === undefined) {
        return fallbackKey ? t(fallbackKey, { defaultValue: fallbackText }) : fallbackText;
      }
      if (typeof text === 'string') return t(text, { defaultValue: text });
      return (
        text[locale] ?? text[locale.split('-')[0] ?? ''] ?? Object.values(text)[0] ?? fallbackText
      );
    },
    [t, locale],
  );
}
