import type { AccessRule, BncCoreConfig, I18nText, ResourceIcon, RouterAdapter } from '@bncui/core';
import type { ComponentType, ReactNode } from 'react';
import type { ThemeOptions } from '../theme/buildTheme';

/** Page écrite à la main, ajoutée aux routes (et au menu si `label` est fourni). */
export interface CustomRoute {
  /** Chemin absolu, ex. '/reports'. Les paramètres sont permis : '/reports/:id'. */
  path: string;
  component: ComponentType;
  /** Libellé du menu et du breadcrumb. Sans libellé, la route n'apparaît pas dans le menu. */
  label?: I18nText;
  icon?: ResourceIcon;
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

/** Entrée libre de la sidebar (aide, bouton Créer…). */
export interface SiderEntry {
  label: I18nText;
  icon?: ResourceIcon;
  /** Page à ouvrir, ou `onClick`. */
  path?: string;
  onClick?: () => void;
}

export interface LayoutOptions {
  /**
   * `classic` : sidebar et header collés aux bords. `floating` : sidebar arrondie détachée du
   * fond, date du jour dans le header, paramètres en bas de la sidebar. Défaut : `classic`.
   */
  variant?: 'classic' | 'floating';
  /** Bouton en haut de la sidebar, ex. « Créer ». */
  siderAction?: SiderEntry;
  /** Entrées en bas de la sidebar, ex. « Aide ». */
  siderFooter?: SiderEntry[];
  /** Compteurs du menu, par chemin : `{ '/tasks': 22 }`. */
  menuBadges?: Record<string, ReactNode>;
  /** Largeur de la sidebar dépliée, en px. Défaut : 232. */
  siderWidth?: number;
  /** Éléments ajoutés dans le header, avant les sélecteurs de thème et de langue. */
  headerExtra?: ReactNode;
}

/**
 * Configuration du projet web (bnc.config.tsx) : la configuration partagée avec le mobile
 * (app, données, auth, resources, i18n, formats), plus l'affichage web.
 */
export interface BncConfig extends BncCoreConfig {
  theme?: ThemeOptions;
  /** Adaptateur de routing, ex. `reactRouter()`. Requis par <BncApp>. */
  router?: RouterAdapter;
  /** Page d'accueil : true (page fournie), un composant, ou false (redirige vers la première resource). */
  home?: boolean | ComponentType;
  routes?: CustomRoute[];
  pages?: PagesOptions;
  layout?: LayoutOptions;
  /** Icônes ajoutées aux noms neutres fournis (`icon: 'invoice'`), ou qui les remplacent. */
  icons?: Record<string, ReactNode>;
}

/** Aide au typage de `bnc.config.ts`. */
export function defineConfig<const T extends BncConfig>(config: T): T {
  return config;
}
