import type { QueryClient } from '@tanstack/react-query';
import type { ComponentType, ReactNode } from 'react';
import type { DataProvider } from '../data/types';
import type { AuthProvider } from '../core/auth/types';
import type { AnyResource } from '../core/resources/registry';
import type { AccessRule } from '../core/resources/types';
import type { I18nText } from '../core/text';
import type { I18nOptions } from '../i18n/types';
import type { RouterAdapter } from '../router/types';
import type { ThemeOptions } from '../theme/buildTheme';

export interface AppOptions {
  /** Nom de l'application (titre, header, page de connexion). */
  name: string;
  /** URL du logo. */
  logo?: string;
}

/** Page écrite à la main, ajoutée aux routes (et au menu si `label` est fourni). */
export interface CustomRoute {
  /** Chemin absolu, ex. '/reports'. Les paramètres sont permis : '/reports/:id'. */
  path: string;
  component: ComponentType;
  /** Libellé du menu et du breadcrumb. Sans libellé, la route n'apparaît pas dans le menu. */
  label?: I18nText;
  icon?: ReactNode;
  menu?: { order?: number; group?: string; hidden?: boolean };
  /** Rôles autorisés ou fonction de décision. Absent : tout utilisateur connecté. */
  access?: AccessRule;
  /** false : page hors du layout (plein écran). Défaut : true. */
  layout?: boolean;
  /** true : accessible sans être connecté. */
  public?: boolean;
}

export interface PagesOptions {
  /** Remplace la page de connexion. */
  login?: ComponentType;
  /** Remplace la page Profil, ou `false` pour la retirer. */
  profile?: ComponentType | false;
  /** Remplace la page Paramètres, ou `false` pour la retirer. */
  settings?: ComponentType | false;
  notFound?: ComponentType;
  forbidden?: ComponentType;
}

export interface LayoutOptions {
  /** Largeur de la sidebar dépliée, en px. Défaut : 232. */
  siderWidth?: number;
  /** Éléments ajoutés dans le header, avant les sélecteurs de thème et de langue. */
  headerExtra?: ReactNode;
}

export interface FormatOptions {
  /** Devise par défaut des champs `money` (code ISO 4217). Défaut : 'EUR'. */
  currency?: string;
}

/** Configuration du projet hôte (bnc.config.ts). */
export interface BncConfig {
  app: AppOptions;
  theme?: ThemeOptions;
  i18n?: I18nOptions;
  /** Adaptateur de routing, ex. `reactRouter()`. Requis par <BncApp>. */
  router?: RouterAdapter;
  /** Authentification. Sans authProvider, l'app est accessible sans connexion. */
  authProvider?: AuthProvider;
  /** Accès aux données des resources. */
  dataProvider?: DataProvider;
  /** Providers supplémentaires, choisis par `resource.dataProvider`. */
  dataProviders?: Record<string, DataProvider>;
  /** Client TanStack Query, si le projet en a déjà un. */
  queryClient?: QueryClient;
  resources?: AnyResource[];
  /** Page d'accueil : true (page fournie), un composant, ou false (redirige vers la première resource). */
  home?: boolean | ComponentType;
  routes?: CustomRoute[];
  pages?: PagesOptions;
  layout?: LayoutOptions;
  formats?: FormatOptions;
}

/** Aide au typage de `bnc.config.ts`. */
export function defineConfig<const T extends BncConfig>(config: T): T {
  return config;
}
