// Application
export { BncApp, type BncAppProps } from './app/BncApp';
export { BncProvider, useBncConfig, type BncProviderProps } from './app/BncProvider';
export {
  defineConfig,
  type AppOptions,
  type BncConfig,
  type CustomRoute,
  type LayoutOptions,
  type PagesOptions,
} from './app/config';

// Resources
export { defineResource } from './core/resources/defineResource';
export {
  createResourceRegistry,
  type AnyResource,
  type ResourceRegistry,
} from './core/resources/registry';
export {
  useResourceLabel,
  useResourceNavigation,
  useResourcePage,
  useResourceRegistry,
} from './core/resources/RegistryContext';
export type * from './core/resources/types';
export { humanize, useResolveText, type I18nText } from './core/text';

// Auth et permissions
export { useAuth, type AuthContextValue, type AuthStatus } from './core/auth/AuthContext';
export type { AuthProvider, CheckResult, Identity, LoginResult } from './core/auth/types';
export { Can, evaluateRule, useAccess, useCan, type CanFn } from './core/access/AccessContext';

// Routing
export { useRouterAdapter } from './router/RouterContext';
export type {
  AppRoute,
  LinkProps,
  NavigateOptions,
  RouterAdapter,
  RouterLocation,
} from './router/types';

// Layout et pages
export { DashboardLayout } from './layout/DashboardLayout';
export { PageMeta, useBreadcrumbs, type Crumb } from './layout/PageMeta';
export { UserMenu } from './layout/UserMenu';
export { ForbiddenPage, NotFoundPage } from './pages/ErrorPages';
export { GeneratedResourcePage } from './pages/GeneratedResourcePage';
export { HomePage } from './pages/HomePage';
export { LoginPage, type LoginFormValues, type LoginPageProps } from './pages/LoginPage';
export { ProfilePage } from './pages/ProfilePage';
export { SettingsPage } from './pages/SettingsPage';

// Composants
export { FullPageSpin } from './components/FullPageSpin';
export { LanguageSwitcher, type LanguageSwitcherProps } from './components/LanguageSwitcher';
export { PageHeader, type PageHeaderProps } from './components/PageHeader';
export { ThemeSwitcher, type ThemeSwitcherProps } from './components/ThemeSwitcher';

// Thème et i18n
export * from './i18n';
export * from './theme';
