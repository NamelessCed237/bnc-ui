import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from 'react-native-paper';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface NativeThemeOptions {
  /** Couleur principale (boutons, éléments actifs). Défaut : celle de Material Design 3. */
  primaryColor?: string;
  /** Mode au premier lancement. Défaut : 'system'. */
  defaultMode?: ThemeMode;
  /** Arrondi des composants Paper. */
  roundness?: number;
  /** Couleurs Paper remplacées en mode clair ou sombre. */
  light?: Partial<MD3Theme['colors']>;
  dark?: Partial<MD3Theme['colors']>;
}

/** Texte lisible (blanc ou presque noir) sur une couleur de fond '#rrggbb'. */
export function readableOn(color: string): string {
  const hex = /^#?([0-9a-f]{6})$/i.exec(color)?.[1];
  if (!hex) return '#ffffff';
  const [r, g, b] = [0, 2, 4].map((index) => {
    const channel = parseInt(hex.slice(index, index + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.4 ? '#1c1b1f' : '#ffffff';
}

/** Thème React Native Paper (Material Design 3) à partir des options du projet. */
export function buildPaperTheme(options: NativeThemeOptions = {}, dark = false): MD3Theme {
  const base = dark ? MD3DarkTheme : MD3LightTheme;
  return {
    ...base,
    roundness: options.roundness ?? base.roundness,
    colors: {
      ...base.colors,
      ...(options.primaryColor
        ? { primary: options.primaryColor, onPrimary: readableOn(options.primaryColor) }
        : {}),
      ...(dark ? options.dark : options.light),
    },
  };
}
