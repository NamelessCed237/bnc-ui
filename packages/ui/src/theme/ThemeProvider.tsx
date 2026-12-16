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

  // Synchronise les onglets ouverts sur la même app.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey && isThemeMode(event.newValue)) setModeState(event.newValue);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [storageKey]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', resolvedMode);
    root.style.colorScheme = resolvedMode;
  }, [resolvedMode]);

  const themeConfig = useMemo(
    () => buildThemeConfig(options, resolvedMode),
    [options, resolvedMode],
  );

  const value = useMemo<ThemeContextValue>(
    () => ({ mode, resolvedMode, setMode, themeConfig }),
    [mode, resolvedMode, setMode, themeConfig],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeMode(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context)
    throw new Error('useThemeMode doit être utilisé dans <BncProvider> ou <ThemeProvider>.');
  return context;
}
