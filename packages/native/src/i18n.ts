import type { I18nPlatform, KeyValueStorage, TextDirection } from '@bncui/core';
import { getLocales } from 'expo-localization';
import { I18nManager, Platform } from 'react-native';

/**
 * Ce que le mobile apporte à l'i18n du core : langues de l'appareil, stockage de l'app,
 * sens de lecture (I18nManager sur iOS et Android, attributs de <html> avec Expo web).
 */
export function nativeI18nPlatform(storage?: KeyValueStorage): I18nPlatform {
  return {
    storage,
    preferredLocales: () => getLocales().map((locale) => locale.languageTag),
    onApply: (loaded) => {
      if (Platform.OS === 'web') {
        if (typeof document === 'undefined') return;
        document.documentElement.lang = loaded.code;
        document.documentElement.dir = loaded.dir;
        return;
      }
      const rtl = loaded.dir === 'rtl';
      I18nManager.allowRTL(true);
      // Pris en compte au prochain lancement de l'app (limite de React Native).
      if (I18nManager.isRTL !== rtl) I18nManager.forceRTL(rtl);
    },
  };
}

/** Vrai si l'app doit redémarrer pour afficher ce sens de lecture (iOS et Android). */
export function needsRestartForDirection(direction: TextDirection): boolean {
  return Platform.OS !== 'web' && I18nManager.isRTL !== (direction === 'rtl');
}
