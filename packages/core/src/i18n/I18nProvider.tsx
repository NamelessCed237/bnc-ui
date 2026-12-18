import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { writeStorage } from '../storage';
import { applyLocale, createBncI18n, type BncI18n, type LocaleInfo } from './createI18n';
import type { I18nOptions, I18nPlatform, LoadedLocale, MessageKey, TextDirection } from './types';

export interface LocaleContextValue {
  locale: string;
  direction: TextDirection;
  locales: LocaleInfo[];
  /** Locale Ant Design chargée (web), sinon undefined. */
  antdLocale: unknown;
  /** Change la langue (charge ses ressources si besoin) et mémorise le choix. */
  setLocale: (code: string) => Promise<void>;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export interface I18nProviderProps {
  options?: I18nOptions;
  /** Apports de la plateforme (web, mobile). */
  platform?: I18nPlatform;
  /** Affiché pendant le chargement initial d'une langue asynchrone. */
  fallback?: ReactNode;
  children: ReactNode;
}

function loadInitial(bnc: BncI18n): { initial: string; loaded: LoadedLocale | null } {
  const initial = bnc.detectInitialLocale();
  // La langue de secours est chargée d'abord : elle complète les clés manquantes.
  if (bnc.hasLocale(bnc.fallbackLocale)) bnc.loadLocaleSync(bnc.fallbackLocale);
  const loaded = bnc.loadLocaleSync(initial);
  // Appliquée tout de suite pour que le premier rendu soit déjà dans la bonne langue.
  if (loaded) applyLocale(bnc, loaded);
  return { initial, loaded };
}

export function I18nProvider({ options, platform, fallback = null, children }: I18nProviderProps) {
  const [bnc] = useState(() => createBncI18n(options, platform));
  const [start] = useState(() => loadInitial(bnc));
  const [loaded, setLoaded] = useState<LoadedLocale | null>(start.loaded);

  const activate = useCallback(
    (next: LoadedLocale) => {
      applyLocale(bnc, next);
      setLoaded(next);
    },
    [bnc],
  );

  // Langue chargée à la demande (ajoutée par le projet hôte).
  useEffect(() => {
    if (start.loaded) return;
    let cancelled = false;
    const fallbackLoad = bnc.hasLocale(bnc.fallbackLocale)
      ? bnc.loadLocale(bnc.fallbackLocale)
      : Promise.resolve();
    void fallbackLoad
      .then(() => bnc.loadLocale(start.initial))
      .then((next) => {
        if (!cancelled) activate(next);
      });
    return () => {
      cancelled = true;
    };
  }, [bnc, start, activate]);

  const setLocale = useCallback(
    async (code: string) => {
      const next = await bnc.requestLocale(code);
      if (!next) return; // un changement plus récent a eu lieu
      activate(next);
      writeStorage(bnc.storage, bnc.storageKey, code);
    },
    [bnc, activate],
  );

  const value = useMemo<LocaleContextValue | null>(
    () =>
      loaded && {
        locale: loaded.code,
        direction: loaded.dir,
        locales: bnc.locales,
        antdLocale: loaded.antdLocale,
        setLocale,
      },
    [loaded, bnc, setLocale],
  );

  if (!value) return <>{fallback}</>;

  return (
    <I18nextProvider i18n={bnc.i18n}>
      <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
    </I18nextProvider>
  );
}

export function useLocale(): LocaleContextValue {
  const context = useContext(LocaleContext);
  if (!context)
    throw new Error('useLocale doit être utilisé dans <BncProvider> ou <I18nProvider>.');
  return context;
}

export type TranslateFn = (
  key: MessageKey | (string & {}),
  options?: Record<string, unknown>,
) => string;

/** Traduction typée : autocomplétion sur les clés du package, clés libres acceptées pour celles du projet. */
export function useT(): TranslateFn {
  const { t } = useTranslation();
  return t as unknown as TranslateFn;
}
