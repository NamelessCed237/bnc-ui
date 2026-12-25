// @bncui/ui : rendu web (Ant Design) de bnc-ui.
// Tout le cœur partagé avec le mobile (resources, données, auth, permissions, i18n) vient de @bncui/core
// et reste importable depuis '@bncui/ui', comme avant.
export * from '@bncui/core';

// Application web
export { BncApp, type BncAppProps } from './app/BncApp';
export {
  BncProvider,
  useBncConfig,
  useOptionalBncConfig,
  type BncProviderProps,
} from './app/BncProvider';
export {
  defineConfig,
  type BncConfig,
  type CustomRoute,
  type LayoutOptions,
  type SiderEntry,
  type PagesOptions,
} from './app/config';
export { webI18nPlatform } from './i18n/web';
export { BncIcon, type BncIconProps } from './icons';

// Layout et pages
export { DashboardLayout, type DashboardLayoutProps } from './layout/DashboardLayout';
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

// Champs
export { FieldInput, type FieldInputProps as FieldInputComponentProps } from './fields/FieldInput';
export { FieldValue, type FieldValueProps } from './fields/FieldValue';

// Composants
export { ChartCard, useChartTheme, type ChartCardProps } from './components/ChartCard';
export { DataTable, type DataTableProps } from './components/DataTable/DataTable';
export { CardList, type CardListProps } from './components/DataTable/CardList';
export { ResourceFilters, type ResourceFiltersProps } from './components/DataTable/ResourceFilters';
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
export { PaymentButton, type PaymentButtonProps } from './components/PaymentButton';
export { TaskBoard, type TaskBoardProps, type TaskView } from './components/TaskBoard/TaskBoard';
export {
  ResourceTaskBoard,
  type ResourceTaskBoardProps,
} from './components/TaskBoard/ResourceTaskBoard';
export { TaskCard, type TaskCardProps } from './components/TaskBoard/TaskCard';
export { TaskDetails, type TaskDetailsProps } from './components/TaskBoard/TaskDetails';
export { ThemeCustomizer } from './components/ThemeCustomizer';
export { ThemeSwitcher, type ThemeSwitcherProps } from './components/ThemeSwitcher';

// Thème
export * from './theme';
