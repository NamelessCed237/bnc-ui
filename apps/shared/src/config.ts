// Types des locales dayjs, visibles aussi des apps qui importent ce fichier (web, mobile).
// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path="./dayjs-locales.d.ts" />
import { defineCoreConfig } from '@bncui/core';
import en from './locales/en';
import fr from './locales/fr';
import { categories, invoices, orders, products, users } from './resources';

/**
 * Configuration écrite une fois pour le web et le mobile : resources, langues, formats.
 * Chaque app y ajoute ce qui lui est propre (thème, routes, auth et données selon la plateforme).
 */
export const sharedConfig = defineCoreConfig({
  app: { name: 'Playground' },
  resources: [products, categories, orders, invoices, users],
  i18n: {
    defaultLocale: 'fr',
    fallbackLocale: 'en',
    locales: {
      // Clés du projet ajoutées aux langues fournies par le package.
      fr: { messages: fr },
      en: { messages: en },
      // Langues ajoutées par le projet, chargées à la demande.
      es: {
        label: 'Español',
        messages: () => import('./locales/es'),
        dayjs: () => import('dayjs/locale/es'),
      },
      ar: {
        label: 'العربية',
        messages: () => import('./locales/ar'),
        dayjs: () => import('dayjs/locale/ar'),
        dir: 'rtl',
      },
    },
    // Surcharge d'une traduction du package, sans le modifier.
    overrides: {
      fr: { common: { save: 'Valider' } },
    },
  },
});
