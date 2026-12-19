import type { I18nPlatform, KeyValueStorage, LoadedLocale } from '@bncui/core';
import type { Locale } from 'antd/es/locale';
import enUSModule from 'antd/locale/en_US';
import frFRModule from 'antd/locale/fr_FR';

/** Les modules CJS d'antd arrivent parfois enveloppés dans `{ default }` selon le bundler. */
function unwrap<T>(mod: T | { default: T }): T {
  if (mod && typeof mod === 'object' && 'default' in mod) {
    return unwrap((mod as { default: T }).default);
  }
  return mod as T;
}

/** Ce que le web apporte à l'i18n du core : locales antd de fr et en, attributs lang et dir de <html>. */
export function webI18nPlatform(storage?: KeyValueStorage): I18nPlatform {
  return {
    storage,
    locales: {
      fr: { antd: unwrap(frFRModule as Locale) },
      en: { antd: unwrap(enUSModule as Locale) },
    },
    onApply: (loaded: LoadedLocale) => {
      if (typeof document === 'undefined') return;
      document.documentElement.lang = loaded.code;
      document.documentElement.dir = loaded.dir;
    },
  };
}
