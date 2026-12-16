import type { Locale } from 'antd/es/locale';
import enUSModule from 'antd/locale/en_US';
import frFRModule from 'antd/locale/fr_FR';
import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import { createInstance, type i18n as I18nInstance } from 'i18next';
import { deepMerge } from '../utils/deepMerge';
import { en } from './locales/en';
import { fr } from './locales/fr';
import type {
  I18nOptions,
  LoadedLocale,
  LocaleDefinition,
  MaybeLoader,
  PartialMessages,
} from './types';

export const DEFAULT_LOCALE_STORAGE_KEY = 'bnc-locale';
const NAMESPACE = 'translation';

/** Les modules CJS d'antd arrivent parfois enveloppés dans `{ default }` selon le bundler. */
function unwrap<T>(mod: T | { default: T }): T {
  if (mod && typeof mod === 'object' && 'default' in mod) {
    return unwrap((mod as { default: T }).default);
  }
  return mod as T;
}

const BUILTIN_LOCALES: Record<string, LocaleDefinition> = {
  fr: { label: 'Français', messages: fr, antd: unwrap(frFRModule as Locale), dayjsName: 'fr' },
  en: { label: 'English', messages: en, antd: unwrap(enUSModule as Locale), dayjsName: 'en' },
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
  locales: LocaleInfo[];
  hasLocale: (code: string) => boolean;
  /** Langue de départ : mémorisée, sinon celle du navigateur, sinon la langue par défaut. */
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

export function createBncI18n(options: I18nOptions = {}): BncI18n {
  const defaultLocale = options.defaultLocale ?? 'fr';
  const fallbackLocale = options.fallbackLocale ?? 'en';
  const storageKey = options.storageKey ?? DEFAULT_LOCALE_STORAGE_KEY;

  const registry: Record<string, LocaleDefinition> = { ...BUILTIN_LOCALES };
  for (const [code, definition] of Object.entries(options.locales ?? {})) {
    registry[code] = { label: code, ...registry[code], ...definition } as LocaleDefinition;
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

  const toLoaded = (
    code: string,
    antdLocale: Locale | undefined,
    dayjsName: string,
  ): LoadedLocale => ({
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
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored && hasLocale(stored)) return stored;
    } catch {
      // localStorage indisponible
    }
    if (options.detectBrowserLocale !== false && typeof navigator !== 'undefined') {
      for (const language of navigator.languages ?? [navigator.language]) {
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

/** Applique la langue chargée aux éléments globaux : i18next, dayjs et la balise <html>. */
export function applyLocale(bnc: BncI18n, loaded: LoadedLocale): void {
  void bnc.i18n.changeLanguage(loaded.code);
  dayjs.locale(loaded.dayjsName);
  if (typeof document !== 'undefined') {
    document.documentElement.lang = loaded.code;
    document.documentElement.dir = loaded.dir;
  }
}
