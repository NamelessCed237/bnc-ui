// Application
export { BncApp, type BncAppProps } from './app/BncApp';
export {
  BncProvider,
  useBncConfig,
  useOptionalBncConfig,
  type BncProviderProps,
} from './app/BncProvider';
export {
  defineConfig,
  type AppOptions,
  type BncConfig,
  type CustomRoute,
  type FormatOptions,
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
  useOptionalResourceRegistry,
  useResourcePage,
  useResourceRegistry,
} from './core/resources/RegistryContext';
export type * from './core/resources/types';
export { humanize, useResolveText, type I18nText } from './core/text';

// Auth et permissions
export { useAuth, type AuthContextValue, type AuthStatus } from './core/auth/AuthContext';
export type { AuthProvider, CheckResult, Identity, LoginResult } from './core/auth/types';
export {
  Can,
  evaluateRule,
  useAccess,
  useCan,
  useCanFn,
  type CanFn,
} from './core/access/AccessContext';

// Routing
export { useOptionalRouterAdapter, useRouterAdapter } from './router/RouterContext';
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
export { FormPage, ResourceForm, type ResourceFormProps } from './pages/crud/FormPage';
export { ListPage } from './pages/crud/ListPage';
export { ShowPage } from './pages/crud/ShowPage';
export { GeneratedResourcePage } from './pages/GeneratedResourcePage';
export { HomePage } from './pages/HomePage';
export { LoginPage, type LoginFormValues, type LoginPageProps } from './pages/LoginPage';
export { ProfilePage } from './pages/ProfilePage';
export { SettingsPage } from './pages/SettingsPage';

// Données
export * from './data';

// Champs
export { FieldInput, type FieldInputProps as FieldInputComponentProps } from './fields/FieldInput';
export { FieldValue, type FieldValueProps } from './fields/FieldValue';
export { recordLabel, useFieldText, useFormatters } from './fields/helpers';

// Composants
export { ChartCard, useChartTheme, type ChartCardProps } from './components/ChartCard';
export { DataTable, type DataTableProps } from './components/DataTable/DataTable';
export { CardList, type CardListProps } from './components/DataTable/CardList';
export { ResourceFilters, type ResourceFiltersProps } from './components/DataTable/ResourceFilters';
export { filterKind, toCrudFilters, type FilterKind } from './components/DataTable/filters';
export type { FilterValues } from './components/DataTable/state';
export {
  ResourceDetails,
  ResourceStat,
  ResourceTable,
  ResourceValue,
  type ResourceDetailsProps,
  type ResourceStatProps,
  type ResourceValueProps,
} from './components/ResourceComponents';
export { ResourceSelect, type ResourceSelectProps } from './components/ResourceSelect';
export { FormBuilder, type FormBuilderProps } from './components/FormBuilder';
export { StatCard, type StatCardProps } from './components/StatCard';
export { FullPageSpin } from './components/FullPageSpin';
export { LanguageSwitcher, type LanguageSwitcherProps } from './components/LanguageSwitcher';
export { PageHeader, type PageHeaderProps } from './components/PageHeader';
export { ThemeSwitcher, type ThemeSwitcherProps } from './components/ThemeSwitcher';

// Thème et i18n
export * from './i18n';
export * from './theme';
