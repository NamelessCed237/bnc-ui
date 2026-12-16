import type { ComponentType, ReactNode } from 'react';
import { FullPageSpin } from '../components/FullPageSpin';
import { evaluateRule, useAccess } from '../core/access/AccessContext';
import { useAuth } from '../core/auth/AuthContext';
import type { AnyResource, ResourceRegistry } from '../core/resources/registry';
import {
  ResourcePageProvider,
  useResourceLabel,
  useResourceRegistry,
} from '../core/resources/RegistryContext';
import type { PageAction } from '../core/resources/types';
import { useResolveText } from '../core/text';
import { useT } from '../i18n/I18nProvider';
import { DashboardLayout } from '../layout/DashboardLayout';
import { PageMeta, type Crumb } from '../layout/PageMeta';
import { ForbiddenPage, NotFoundPage } from '../pages/ErrorPages';
import { GeneratedResourcePage } from '../pages/GeneratedResourcePage';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';
import { ProfilePage } from '../pages/ProfilePage';
import { SettingsPage } from '../pages/SettingsPage';
import { useRouterAdapter } from '../router/RouterContext';
import type { AppRoute } from '../router/types';
import { useBncConfig } from './BncProvider';
import type { BncConfig, CustomRoute } from './config';

/** Fil d'Ariane commençant par l'accueil (s'il existe). */
function useCrumbs(rest: Crumb[]): Crumb[] {
  const { home } = useBncConfig();
  const t = useT();
  return home === false ? rest : [{ label: t('layout.home'), path: '/' }, ...rest];
}

function Page({ crumbs, children }: { crumbs: Crumb[]; children: ReactNode }) {
  const { app } = useBncConfig();
  return (
    <>
      <PageMeta crumbs={crumbs} appName={app.name} />
      {children}
    </>
  );
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { enabled, status } = useAuth();
  const router = useRouterAdapter();
  const { pathname, search } = router.useLocation();
  if (!enabled || status === 'authenticated') return <>{children}</>;
  if (status === 'loading') return <FullPageSpin />;
  return <router.Navigate to="/login" replace state={{ from: `${pathname}${search}` }} />;
}

function Forbidden() {
  const Component = useBncConfig().pages?.forbidden ?? ForbiddenPage;
  return <Component />;
}

function ProtectedLayout() {
  const { Outlet } = useRouterAdapter();
  return (
    <RequireAuth>
      <DashboardLayout>
        <Outlet />
      </DashboardLayout>
    </RequireAuth>
  );
}

function ResourceRoute({ resource, action }: { resource: AnyResource; action: PageAction }) {
  const { can, ready } = useAccess();
  const label = useResourceLabel()(resource);
  const { id } = useRouterAdapter().useParams();
  const t = useT();
  const crumbs = useCrumbs([
    { label, path: resource.path },
    ...(action === 'list' ? [] : [{ label: t(`crud.${action}`, { id, resource: label }) }]),
  ]);

  if (!ready) return <FullPageSpin />;
  if (!can(resource.name, action)) {
    return (
      <Page crumbs={crumbs}>
        <Forbidden />
      </Page>
    );
  }
  const Component = resource.pages[action]?.component ?? GeneratedResourcePage;
  return (
    <ResourcePageProvider value={{ resource, action }}>
      <Page crumbs={crumbs}>
        <Component />
      </Page>
    </ResourcePageProvider>
  );
}

function CustomRouteElement({ route }: { route: CustomRoute }) {
  const { roles } = useAuth();
  const resolve = useResolveText();
  const crumbs = useCrumbs(route.label ? [{ label: resolve(route.label) }] : []);
  const allowed = evaluateRule(route.access, roles);
  const Component = route.component;
  return <Page crumbs={crumbs}>{allowed ? <Component /> : <Forbidden />}</Page>;
}

function SimplePage({
  component: Component,
  titleKey,
}: {
  component: ComponentType;
  titleKey: string;
}) {
  const t = useT();
  const crumbs = useCrumbs([{ label: t(titleKey) }]);
  return (
    <Page crumbs={crumbs}>
      <Component />
    </Page>
  );
}

function HomeRoute() {
  const { home } = useBncConfig();
  const registry = useResourceRegistry();
  const { can, ready } = useAccess();
  const router = useRouterAdapter();
  const t = useT();

  if (home === false) {
    if (!ready) return <FullPageSpin />;
    const first = registry.all.find(
      (resource) => resource.pages.list && can(resource.name, 'list'),
    );
    return first ? <router.Navigate to={first.path} replace /> : <Forbidden />;
  }
  const Component = typeof home === 'function' ? home : HomePage;
  return (
    <Page crumbs={[{ label: t('layout.home') }]}>
      <Component />
    </Page>
  );
}

function NotFoundRoute() {
  const Component = useBncConfig().pages?.notFound ?? NotFoundPage;
  const t = useT();
  const crumbs = useCrumbs([{ label: t('errors.notFoundTitle') }]);
  return (
    <Page crumbs={crumbs}>
      <Component />
    </Page>
  );
}

function LoginRoute() {
  const Component = useBncConfig().pages?.login ?? LoginPage;
  const t = useT();
  return (
    <Page crumbs={[{ label: t('auth.title') }]}>
      <Component />
    </Page>
  );
}

const PAGE_PATHS: Record<PageAction, string> = {
  list: '',
  create: '/create',
  show: '/:id',
  edit: '/:id/edit',
};

const relative = (path: string) => path.replace(/^\/+/, '');

/** Routes de l'application, générées à partir de la config et des resources. */
export function buildRoutes(config: BncConfig, registry: ResourceRegistry): AppRoute[] {
  const layoutChildren: AppRoute[] = [{ index: true, element: <HomeRoute /> }];

  for (const resource of registry.all) {
    for (const action of Object.keys(PAGE_PATHS) as PageAction[]) {
      if (!resource.pages[action]) continue;
      layoutChildren.push({
        path: relative(`${resource.path}${PAGE_PATHS[action]}`),
        element: <ResourceRoute resource={resource} action={action} />,
      });
    }
  }

  if (config.authProvider && config.pages?.profile !== false) {
    layoutChildren.push({
      path: 'profile',
      element: (
        <SimplePage component={config.pages?.profile || ProfilePage} titleKey="profile.title" />
      ),
    });
  }
  if (config.pages?.settings !== false) {
    layoutChildren.push({
      path: 'settings',
      element: (
        <SimplePage component={config.pages?.settings || SettingsPage} titleKey="settings.title" />
      ),
    });
  }

  const standalone: AppRoute[] = [];
  for (const route of config.routes ?? []) {
    const element = <CustomRouteElement route={route} />;
    if (route.layout === false) {
      standalone.push({
        path: route.path,
        element: route.public ? element : <RequireAuth>{element}</RequireAuth>,
      });
    } else {
      layoutChildren.push({ path: relative(route.path), element });
    }
  }

  layoutChildren.push({ path: '*', element: <NotFoundRoute /> });

  return [
    ...(config.authProvider ? [{ path: '/login', element: <LoginRoute /> }] : []),
    ...standalone,
    { path: '/', element: <ProtectedLayout />, children: layoutChildren },
  ];
}
