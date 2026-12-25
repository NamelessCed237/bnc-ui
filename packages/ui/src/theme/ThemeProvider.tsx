import { COLOR_THEMES, parseThemeColors, type ColorTheme, type ThemeColors } from '@bncui/core';
import type { ThemeConfig } from 'antd';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { buildThemeConfig, type ThemeOptions } from './buildTheme';
import {
  DEFAULT_THEME_STORAGE_KEY,
  isThemeMode,
  type ResolvedThemeMode,
  type ThemeMode,
} from './script';

export interface ThemeContextValue {
  /** Choix de l'utilisateur : light, dark ou system. */
  mode: ThemeMode;
  /** Mode réellement appliqué. */
  resolvedMode: ResolvedThemeMode;
  setMode: (mode: ThemeMode) => void;
  /** Couleurs choisies par l'utilisateur ; vide : celles du projet. */
  colors: ThemeColors;
  /** Remplace les couleurs choisies ; `{}` revient à celles du projet. */
  setColors: (colors: ThemeColors) => void;
  /** Couleurs du projet, sans le choix de l'utilisateur. */
  defaultColors: Required<ThemeColors>;
  /** L'utilisateur peut choisir ses couleurs (option `userColors`). */
  userColors: boolean;
  /** Thèmes prêts à l'emploi proposés à l'utilisateur. */
  colorThemes: readonly ColorTheme[];
  /** Config prête pour le ConfigProvider d'antd. */
  themeConfig: ThemeConfig;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const DARK_QUERY = '(prefers-color-scheme: dark)';

export function readStoredThemeMode(storageKey: string, fallback: ThemeMode): ThemeMode {
  try {
    const stored = window.localStorage.getItem(storageKey);
    return isThemeMode(stored) ? stored : fallback;
  } catch {
    return fallback;
  }
}

function readStoredColors(key: string): ThemeColors {
  try {
    return parseThemeColors(window.localStorage.getItem(key));
  } catch {
    return {};
  }
}

const NO_COLORS: ThemeColors = {};
// Valeur par défaut des tokens antd colorPrimary et colorInfo.
const ANTD_BLUE = '#1677ff';

function subscribeSystemDark(onChange: () => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const query = window.matchMedia(DARK_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function getSystemDark(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.(DARK_QUERY).matches;
}

export interface ThemeProviderProps {
  options?: ThemeOptions;
  children: ReactNode;
}

export function ThemeProvider({ options = {}, children }: ThemeProviderProps) {
  const storageKey = options.storageKey ?? DEFAULT_THEME_STORAGE_KEY;
  const defaultMode = options.defaultMode ?? 'system';

  const [mode, setModeState] = useState<ThemeMode>(() =>
    readStoredThemeMode(storageKey, defaultMode),
  );
  const systemDark = useSyncExternalStore(subscribeSystemDark, getSystemDark, () => false);
  const resolvedMode: ResolvedThemeMode =
    mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;

  const setMode = useCallback(
    (next: ThemeMode) => {
      setModeState(next);
      try {
        window.localStorage.setItem(storageKey, next);
      } catch {
        // localStorage indisponible (navigation privée, quota) : le choix reste en mémoire.
      }
    },
    [storageKey],
  );

  const colorsKey = `${storageKey}-colors`;
  const userColors = options.userColors ?? true;
  const [storedColors, setStoredColors] = useState<ThemeColors>(() => readStoredColors(colorsKey));
  const colors = userColors ? storedColors : NO_COLORS;
  const setColors = useCallback(
    (next: ThemeColors) => {
      setStoredColors(next);
      try {
        window.localStorage.setItem(colorsKey, JSON.stringify(next));
      } catch {
        // localStorage indisponible : le choix reste en mémoire.
      }
    },
    [colorsKey],
  );

  // Synchronise les onglets ouverts sur la même app.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey && isThemeMode(event.newValue)) setModeState(event.newValue);
      if (event.key === colorsKey) setStoredColors(parseThemeColors(event.newValue));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [storageKey, colorsKey]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', resolvedMode);
    root.style.colorScheme = resolvedMode;
  }, [resolvedMode]);

  const themeConfig = useMemo(
    () => buildThemeConfig(options, resolvedMode, colors),
    [options, resolvedMode, colors],
  );

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      resolvedMode,
      setMode,
      colors,
      setColors,
      defaultColors: {
        primary: options.tokens?.colorPrimary ?? options.primaryColor ?? ANTD_BLUE,
        secondary: options.tokens?.colorLink ?? options.secondaryColor ?? ANTD_BLUE,
      },
      userColors,
      colorThemes: options.colorThemes ?? COLOR_THEMES,
      themeConfig,
    }),
    [mode, resolvedMode, setMode, colors, setColors, options, userColors, themeConfig],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeMode(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context)
    throw new Error('useThemeMode doit être utilisé dans <BncProvider> ou <ThemeProvider>.');
  return context;
}
