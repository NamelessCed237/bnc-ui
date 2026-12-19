import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import { createInstance, type i18n as I18nInstance } from 'i18next';
import { defaultStorage, readStorage, type KeyValueStorage } from '../storage';
import { deepMerge } from '../utils/deepMerge';
import { en } from './locales/en';
import { fr } from './locales/fr';
import type {
  I18nOptions,
  I18nPlatform,
  LoadedLocale,
  LocaleDefinition,
  MaybeLoader,
  PartialMessages,
} from './types';

export const DEFAULT_LOCALE_STORAGE_KEY = 'bnc-locale';
const NAMESPACE = 'translation';

/** Les modules CJS (locales antd, dayjs) arrivent parfois enveloppés dans `{ default }` selon le bundler. */
function unwrap<T>(mod: T | { default: T }): T {
  if (mod && typeof mod === 'object' && 'default' in mod) {
    return unwrap((mod as { default: T }).default);
  }
  return mod as T;
}

const BUILTIN_LOCALES: Record<string, LocaleDefinition> = {
  fr: { label: 'Français', messages: fr, dayjsName: 'fr' },
  en: { label: 'English', messages: en, dayjsName: 'en' },
};

function isLoader<T>(
  value: MaybeLoader<T> | undefined,
): value is () => Promise<T | { default: T }> {
  return typeof value === 'function';
}

async function resolveValue<T>(value: MaybeLoader<T> | undefined): Promise<T | undefined> {
  if (value === undefined) return undefined;
  return isLoader(value) ? unwrap(await value()) : value;
}

export interface LocaleInfo {
  code: string;
  label: string;
  dir: 'ltr' | 'rtl';
}

export interface BncI18n {
  i18n: I18nInstance;
  defaultLocale: string;
  fallbackLocale: string;
  storageKey: string;
  storage: KeyValueStorage;
  platform: I18nPlatform;
  locales: LocaleInfo[];
  hasLocale: (code: string) => boolean;
  /** Langue de départ : mémorisée, sinon celle de l'appareil, sinon la langue par défaut. */
  detectInitialLocale: () => string;
  /** Charge une langue sans délai si toutes ses ressources sont déjà disponibles, sinon renvoie null. */
  loadLocaleSync: (code: string) => LoadedLocale | null;
  loadLocale: (code: string) => Promise<LoadedLocale>;
  /**
   * Charge une langue pour l'activer. Renvoie null si un autre changement a été demandé
   * entre-temps, pour que seul le dernier choix de l'utilisateur soit appliqué.
   */
  requestLocale: (code: string) => Promise<LoadedLocale | null>;
}

export function createBncI18n(options: I18nOptions = {}, platform: I18nPlatform = {}): BncI18n {
  const defaultLocale = options.defaultLocale ?? 'fr';
  const fallbackLocale = options.fallbackLocale ?? 'en';
  const storageKey = options.storageKey ?? DEFAULT_LOCALE_STORAGE_KEY;
  const storage = platform.storage ?? defaultStorage();

  // Langues du core, complétées par la plateforme (locales antd…), puis par le projet.
  const registry: Record<string, LocaleDefinition> = { ...BUILTIN_LOCALES };
  for (const source of [platform.locales, options.locales]) {
    for (const [code, definition] of Object.entries(source ?? {})) {
      registry[code] = { label: code, ...registry[code], ...definition } as LocaleDefinition;
    }
  }

  const i18n = createInstance();
  void i18n.init({
    lng: defaultLocale,
    fallbackLng: fallbackLocale,
    resources: {},
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
    initAsync: false,
  });

  const hasLocale = (code: string) => code in registry;

  const getDefinition = (code: string): LocaleDefinition => {
    const definition = registry[code];
    if (!definition)
      throw new Error(
        `[bnc-ui] Langue inconnue : "${code}". Déclarez-la dans config.i18n.locales.`,
      );
    return definition;
  };

  const addMessages = (code: string, messages: PartialMessages | undefined) => {
    if (i18n.hasResourceBundle(code, NAMESPACE)) return;
    // Traductions du package (fr/en), puis celles du projet, puis ses surcharges.
    const builtin = (BUILTIN_LOCALES[code]?.messages ?? {}) as PartialMessages;
    const merged = deepMerge(deepMerge(builtin, messages ?? {}), options.overrides?.[code] ?? {});
    i18n.addResourceBundle(code, NAMESPACE, merged, true, true);
  };

  const toLoaded = (code: string, antdLocale: unknown, dayjsName: string): LoadedLocale => ({
    code,
    antdLocale,
    dayjsName,
    dir: getDefinition(code).dir ?? 'ltr',
  });

  const loadLocaleSync = (code: string): LoadedLocale | null => {
    const definition = getDefinition(code);
    if (isLoader(definition.messages) || isLoader(definition.antd) || definition.dayjs) return null;
    addMessages(code, definition.messages);
    return toLoaded(code, definition.antd, definition.dayjsName ?? code);
  };

  const loadLocale = async (code: string): Promise<LoadedLocale> => {
    const definition = getDefinition(code);
    const [messages, antdLocale, dayjsModule] = await Promise.all([
      resolveValue(definition.messages),
      resolveValue(definition.antd),
      definition.dayjs?.(),
    ]);
    addMessages(code, messages);
    const loadedDayjsName = (
      unwrap(dayjsModule as { name?: string } | undefined) as { name?: string } | undefined
    )?.name;
    return toLoaded(code, antdLocale, definition.dayjsName ?? loadedDayjsName ?? code);
  };

  let latestRequest = 0;
  const requestLocale = async (code: string): Promise<LoadedLocale | null> => {
    const id = ++latestRequest;
    const loaded = loadLocaleSync(code) ?? (await loadLocale(code));
    return id === latestRequest ? loaded : null;
  };

  const detectInitialLocale = (): string => {
    const stored = readStorage(storage, storageKey);
    if (stored && hasLocale(stored)) return stored;
    if (options.detectBrowserLocale !== false) {
      for (const language of preferredLocales(platform)) {
        if (!language) continue;
        if (hasLocale(language)) return language;
        const base = language.split('-')[0];
        if (base && hasLocale(base)) return base;
      }
    }
    return hasLocale(defaultLocale) ? defaultLocale : 'fr';
  };

  return {
    i18n,
    defaultLocale,
    fallbackLocale,
    storageKey,
    storage,
    platform,
    locales: Object.entries(registry).map(([code, definition]) => ({
      code,
      label: definition.label,
      dir: definition.dir ?? 'ltr',
    })),
    hasLocale,
    detectInitialLocale,
    loadLocaleSync,
    loadLocale,
    requestLocale,
  };
}

/** Langues préférées : celles fournies par la plateforme, sinon celles du navigateur. */
function preferredLocales(platform: I18nPlatform): readonly string[] {
  if (platform.preferredLocales) return platform.preferredLocales();
  const nav = (globalThis as { navigator?: { languages?: readonly string[]; language?: string } })
    .navigator;
  return nav?.languages ?? (nav?.language ? [nav.language] : []);
}

/** Applique la langue chargée : i18next, dayjs, puis ce que la plateforme en fait (document, RTL…). */
export function applyLocale(bnc: BncI18n, loaded: LoadedLocale): void {
  void bnc.i18n.changeLanguage(loaded.code);
  dayjs.locale(loaded.dayjsName);
  bnc.platform.onApply?.(loaded);
}
