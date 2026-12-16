import { defineConfig } from '@bnc/ui';
import { theme } from './theme';

export default defineConfig({
  app: { name: 'Playground', logo: '/logo.svg' },
  theme,
  i18n: {
    defaultLocale: 'fr',
    fallbackLocale: 'en',
    locales: {
      es: {
        label: 'Español',
        messages: () => import('./locales/es'),
        antd: () => import('antd/locale/es_ES'),
        dayjs: () => import('dayjs/locale/es'),
      },
      ar: {
        label: 'العربية',
        messages: () => import('./locales/ar'),
        antd: () => import('antd/locale/ar_EG'),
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
