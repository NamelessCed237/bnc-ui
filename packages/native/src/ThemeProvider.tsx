import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { readStorage, writeStorage, type KeyValueStorage } from '@bncui/core';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { PaperProvider, type MD3Theme } from 'react-native-paper';
import { buildPaperTheme, type NativeThemeOptions, type ThemeMode } from './theme';

const STORAGE_KEY = 'bnc-theme-mode';
const MODES: ThemeMode[] = ['light', 'dark', 'system'];

interface ThemeModeValue {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  /** Mode effectif (le système résolu). */
  dark: boolean;
  theme: MD3Theme;
}

const ThemeModeContext = createContext<ThemeModeValue | null>(null);

const paperSettings = {
  icon: (props: { name: string; color?: string; size: number }) => (
    <MaterialCommunityIcons
      {...props}
      name={props.name as keyof typeof MaterialCommunityIcons.glyphMap}
    />
  ),
};

/** Thème Paper clair, sombre ou système, choix mémorisé sur l'appareil. */
export function NativeThemeProvider({
  options,
  storage,
  children,
}: {
  options?: NativeThemeOptions;
  storage: KeyValueStorage;
  children: ReactNode;
}) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>(() => {
    const stored = readStorage(storage, STORAGE_KEY) as ThemeMode | null;
    return stored && MODES.includes(stored) ? stored : (options?.defaultMode ?? 'system');
  });
  const setMode = useCallback(
    (next: ThemeMode) => {
      setModeState(next);
      writeStorage(storage, STORAGE_KEY, next);
    },
    [storage],
  );
  const dark = mode === 'dark' || (mode === 'system' && system === 'dark');
  const theme = useMemo(() => buildPaperTheme(options, dark), [options, dark]);
  const value = useMemo(() => ({ mode, setMode, dark, theme }), [mode, setMode, dark, theme]);
  return (
    <ThemeModeContext.Provider value={value}>
      <PaperProvider theme={theme} settings={paperSettings}>
        {children}
      </PaperProvider>
    </ThemeModeContext.Provider>
  );
}

/** Mode de thème et son réglage (écran Paramètres). */
export function useThemeMode(): ThemeModeValue {
  const context = useContext(ThemeModeContext);
  if (!context) throw new Error('useThemeMode doit être utilisé dans <BncNativeApp>.');
  return context;
}
