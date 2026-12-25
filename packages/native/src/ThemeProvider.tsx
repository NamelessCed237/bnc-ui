import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {
  COLOR_THEMES,
  parseThemeColors,
  readStorage,
  writeStorage,
  type ColorTheme,
  type KeyValueStorage,
  type ThemeColors,
} from '@bncui/core';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { PaperProvider, type MD3Theme } from 'react-native-paper';
import { buildPaperTheme, type NativeThemeOptions, type ThemeMode } from './theme';

const STORAGE_KEY = 'bnc-theme-mode';
const COLORS_KEY = 'bnc-theme-colors';
const NO_COLORS: ThemeColors = {};
// Couleurs par défaut de Material Design 3.
const MD3_COLORS = { primary: '#6750a4', secondary: '#625b71' };
const MODES: ThemeMode[] = ['light', 'dark', 'system'];

interface ThemeModeValue {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  /** Mode effectif (le système résolu). */
  dark: boolean;
  theme: MD3Theme;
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
  const userColors = options?.userColors ?? true;
  const [storedColors, setStoredColors] = useState<ThemeColors>(() =>
    parseThemeColors(readStorage(storage, COLORS_KEY)),
  );
  const colors = userColors ? storedColors : NO_COLORS;
  const setColors = useCallback(
    (next: ThemeColors) => {
      setStoredColors(next);
      writeStorage(storage, COLORS_KEY, JSON.stringify(next));
    },
    [storage],
  );
  const theme = useMemo(() => buildPaperTheme(options, dark, colors), [options, dark, colors]);
  const value = useMemo(
    () => ({
      mode,
      setMode,
      dark,
      theme,
      colors,
      setColors,
      defaultColors: {
        primary: options?.primaryColor ?? MD3_COLORS.primary,
        secondary: options?.secondaryColor ?? MD3_COLORS.secondary,
      },
      userColors,
      colorThemes: options?.colorThemes ?? COLOR_THEMES,
    }),
    [mode, setMode, dark, theme, colors, setColors, options, userColors],
  );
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
