import { AppstoreOutlined, BlockOutlined, BarChartOutlined } from '@ant-design/icons';
import { defineConfig } from '@bnc/ui';
import { restDataProvider } from '@bnc/ui/providers/rest';
import { reactRouter } from '@bnc/ui/router/react-router';
import { authProvider } from './auth';
import en from './locales/en';
import fr from './locales/fr';
import { DemoLogin } from './pages/DemoLogin';
import { Reports } from './pages/Reports';
import { categories, invoices, orders, products, users } from './resources';
import { ResourceDemo } from './pages/ResourceDemo';
import { Showcase } from './Showcase';
import { theme } from './theme';

export default defineConfig({
  app: { name: 'Playground', logo: '/logo.svg' },
  theme,
  router: reactRouter(),
  authProvider,
  dataProvider: restDataProvider({ apiUrl: import.meta.env.VITE_API_URL ?? '/api' }),
  resources: [products, categories, orders, invoices, users],
  routes: [
    {
      path: '/reports',
      component: Reports,
      label: 'app.reports.title',
      icon: <BarChartOutlined />,
      menu: { group: 'sales', order: 40 },
      access: ['admin', 'editor'],
    },
    {
      path: '/resource-components',
      component: ResourceDemo,
      label: 'app.resourceDemo.title',
      icon: <BlockOutlined />,
      menu: { group: 'dev' },
    },
    {
      path: '/showcase',
      component: Showcase,
      label: 'app.showcase',
      icon: <AppstoreOutlined />,
      menu: { group: 'dev' },
    },
  ],
  pages: { login: DemoLogin },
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
