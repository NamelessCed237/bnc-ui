import {
  AppstoreOutlined,
  BarChartOutlined,
  BlockOutlined,
  CheckSquareOutlined,
} from '@ant-design/icons';
import { defineConfig, defineResource, demoPaymentProvider, restPaymentProvider } from '@bncui/ui';
import { restDataProvider } from '@bncui/ui/providers/rest';
import { reactRouter } from '@bncui/ui/router/react-router';
import { categories, createDemoAuthProvider, sharedConfig } from 'demo-shared';
import { CategoryList } from './pages/CategoryList';
import { DemoLogin } from './pages/DemoLogin';
import { Reports } from './pages/Reports';
import { ResourceDemo } from './pages/ResourceDemo';
import { Tasks } from './pages/Tasks';
import { Showcase } from './Showcase';
import { tasks } from './tasks';
import { theme } from './theme';

// Resources, langues et formats viennent de demo-shared, comme pour l'app mobile.
// Ici, seulement ce qui est propre au web : thème, routes, pages, locales Ant Design, API REST.
const { i18n } = sharedConfig;

export default defineConfig({
  ...sharedConfig,
  app: { ...sharedConfig.app, logo: '/logo.svg' },
  theme,
  router: reactRouter(),
  authProvider: createDemoAuthProvider(),
  dataProvider: restDataProvider({ apiUrl: import.meta.env.VITE_API_URL ?? '/api' }),
  // Paiements simulés, ou par apps/payment-server avec VITE_PAYMENTS_URL.
  paymentProvider: import.meta.env.VITE_PAYMENTS_URL
    ? restPaymentProvider({ url: import.meta.env.VITE_PAYMENTS_URL })
    : demoPaymentProvider(),
  // La liste des catégories est une page web écrite à la main.
  resources: [
    ...sharedConfig.resources.map((resource) =>
      resource === categories ? defineResource({ ...categories, list: CategoryList }) : resource,
    ),
    tasks,
  ],
  routes: [
    {
      path: '/tasks',
      component: Tasks,
      label: 'app.tasks.title',
      icon: <CheckSquareOutlined />,
      menu: { order: 5 },
      // La page apporte son propre habillage (sidebar flottante).
      layout: false,
    },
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
    ...i18n,
    locales: {
      ...i18n.locales,
      es: { ...i18n.locales.es, antd: () => import('antd/locale/es_ES') },
      ar: { ...i18n.locales.ar, antd: () => import('antd/locale/ar_EG') },
    },
  },
});
