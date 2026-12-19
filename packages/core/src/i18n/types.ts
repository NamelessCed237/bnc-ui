import type { KeyValueStorage } from '../storage';
import type { fr } from './locales/fr';

type DeepString<T> = { [K in keyof T]: T[K] extends string ? string : DeepString<T[K]> };

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends string ? T[K] : DeepPartial<T[K]>;
};

/** Forme complète des traductions du package. */
export type Messages = DeepString<typeof fr>;

type NestedStrings = { [key: string]: string | NestedStrings };

/** Clés propres au projet hôte, à côté de celles du package. */
export interface ProjectMessages {
  /** Libellés des resources : `resources.products.label`, `resources.products.fields.price`… */
  resources?: Record<string, NestedStrings>;
  /** Libellés des groupes du menu : `menuGroups.catalog`. */
  menuGroups?: Record<string, string>;
  /** Tout autre espace de noms du projet (`app.reports.title`…). */
  [namespace: string]: unknown;
}

/**
 * Traductions d'une langue ajoutée, surchargée ou complétée par le projet.
 * Les clés du package absentes retombent sur la langue de secours.
 */
export type PartialMessages = DeepPartial<Messages> & ProjectMessages;

type Paths<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${Prefix}${K}` : Paths<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

/** Toutes les clés de traduction du package, pour l'autocomplétion. */
export type MessageKey = Paths<Messages>;

export type TextDirection = 'ltr' | 'rtl';

/** Une valeur, ou une fonction qui la charge à la demande (ex. `() => import('./es')`). */
export type MaybeLoader<T> = T | (() => Promise<T | { default: T }>);

export interface LocaleDefinition {
  /** Nom affiché dans le sélecteur de langue, écrit dans la langue elle-même. */
  label: string;
  /** Traductions. */
  messages?: MaybeLoader<PartialMessages>;
  /** Web (@bncui/ui) : locale Ant Design, ex. `() => import('antd/locale/es_ES')`. Ignorée sur mobile. */
  antd?: MaybeLoader<unknown>;
  /** Locale dayjs, ex. `() => import('dayjs/locale/es')`. Le chargement l'enregistre dans dayjs. */
  dayjs?: () => Promise<unknown>;
  /** Nom de la locale dayjs, si différent du code de langue. */
  dayjsName?: string;
  /** Sens d'écriture. Défaut : 'ltr'. */
  dir?: TextDirection;
}

export interface I18nOptions {
  /** Langue utilisée si aucune n'est mémorisée ni détectée. Défaut : 'fr'. */
  defaultLocale?: string;
  /** Langue des clés manquantes. Défaut : 'en'. */
  fallbackLocale?: string;
  /** Langues ajoutées (ou réglages des langues fournies fr / en). */
  locales?: Record<string, Partial<LocaleDefinition>>;
  /** Surcharges de traductions par langue, sans toucher au package. */
  overrides?: Record<string, PartialMessages>;
  /** Détecte la langue du navigateur au premier lancement. Défaut : true. */
  detectBrowserLocale?: boolean;
  /** Clé de stockage de la langue choisie. Défaut : 'bnc-locale'. */
  storageKey?: string;
}

export interface LoadedLocale {
  code: string;
  /** Locale Ant Design chargée (web), sinon undefined. */
  antdLocale: unknown;
  dayjsName: string;
  dir: TextDirection;
}

/** Ce que chaque plateforme (web, mobile) apporte à l'i18n du core. */
export interface I18nPlatform {
  /** Réglages ajoutés aux langues fournies, ex. la locale Ant Design de fr et en sur le web. */
  locales?: Record<string, Partial<LocaleDefinition>>;
  /** Où mémoriser la langue choisie. Défaut : localStorage s'il existe. */
  storage?: KeyValueStorage;
  /** Langues préférées de l'appareil, par ordre. Défaut : celles du navigateur. */
  preferredLocales?: () => readonly string[];
  /** Appelé quand une langue devient active (ex. attributs lang et dir du document). */
  onApply?: (loaded: LoadedLocale) => void;
}
