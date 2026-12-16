import type { Locale } from 'antd/es/locale';
import type { fr } from './locales/fr';

type DeepString<T> = { [K in keyof T]: T[K] extends string ? string : DeepString<T[K]> };

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends string ? T[K] : DeepPartial<T[K]>;
};

/** Forme complète des traductions du package. */
export type Messages = DeepString<typeof fr>;

/** Traductions d'une langue ajoutée ou surchargée : les clés absentes retombent sur la langue de secours. */
export type PartialMessages = DeepPartial<Messages>;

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
  /** Locale antd, ex. `() => import('antd/locale/es_ES')`. */
  antd?: MaybeLoader<Locale>;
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
  /** Clé localStorage de la langue choisie. Défaut : 'bnc-locale'. */
  storageKey?: string;
}

export interface LoadedLocale {
  code: string;
  antdLocale: Locale | undefined;
  dayjsName: string;
  dir: TextDirection;
}
