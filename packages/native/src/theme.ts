import {
  ensureContrast,
  mixColors,
  readableOn,
  type ColorTheme,
  type ThemeColors,
} from '@bncui/core';
import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from 'react-native-paper';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface NativeThemeOptions {
  /** Couleur principale (boutons, éléments actifs). Défaut : celle de Material Design 3. */
  primaryColor?: string;
  /** Couleur secondaire (éléments sélectionnés). Défaut : celle de Material Design 3. */
  secondaryColor?: string;
  /** L'utilisateur peut choisir ses couleurs dans les paramètres. Défaut : true. */
  userColors?: boolean;
  /** Thèmes prêts à l'emploi proposés à l'utilisateur. Défaut : COLOR_THEMES. */
  colorThemes?: readonly ColorTheme[];
  /** Mode au premier lancement. Défaut : 'system'. */
  defaultMode?: ThemeMode;
  /** Arrondi des composants Paper. */
  roundness?: number;
  /** Couleurs Paper remplacées en mode clair ou sombre. */
  light?: Partial<MD3Theme['colors']>;
  dark?: Partial<MD3Theme['colors']>;
}

// Fonds de Material Design 3, en clair et en sombre.
const SURFACES = { light: '#fffbfe', dark: '#1c1b1f' };

/** Couleurs Paper d'un rôle : la couleur, son conteneur (fond doux) et leurs textes. */
function roleColors(color: string, dark: boolean) {
  return {
    color,
    on: readableOn(color),
    container: mixColors(color, dark ? '#000000' : '#ffffff', dark ? 0.6 : 0.82),
    onContainer: mixColors(color, dark ? '#ffffff' : '#000000', dark ? 0.8 : 0.6),
  };
}

/** Couleurs choisies par l'utilisateur, ajustées pour rester lisibles, avec des fonds assortis. */
function userPaperColors(
  colors: ThemeColors,
  dark: boolean,
  base: MD3Theme['colors'],
): Partial<MD3Theme['colors']> {
  const surface = dark ? SURFACES.dark : SURFACES.light;
  const readable = (color: string) =>
    dark ? ensureContrast(color, '#36343b', 4.5) : ensureContrast(color, '#ffffff', 3);
  const result: Partial<MD3Theme['colors']> = {};
  if (colors.primary) {
    const primary = roleColors(readable(colors.primary), dark);
    const tint = (amount: number) => mixColors(surface, primary.color, amount);
    Object.assign(result, {
      primary: primary.color,
      onPrimary: primary.on,
      primaryContainer: primary.container,
      onPrimaryContainer: primary.onContainer,
      surfaceVariant: tint(0.1),
      elevation: {
        ...base.elevation,
        level1: tint(0.05),
        level2: tint(0.08),
        level3: tint(0.11),
        level4: tint(0.12),
        level5: tint(0.14),
      },
    });
  }
  // Sans couleur secondaire choisie, les éléments sélectionnés suivent la principale.
  const accent = colors.secondary ?? colors.primary;
  if (accent) {
    const secondary = roleColors(readable(accent), dark);
    Object.assign(result, {
      secondary: secondary.color,
      onSecondary: secondary.on,
      secondaryContainer: secondary.container,
      onSecondaryContainer: secondary.onContainer,
    });
  }
  return result;
}

/**
 * Thème React Native Paper (Material Design 3) à partir des options du projet.
 * `colors` : couleurs choisies par l'utilisateur, prioritaires sur celles du projet.
 */
export function buildPaperTheme(
  options: NativeThemeOptions = {},
  dark = false,
  colors: ThemeColors = {},
): MD3Theme {
  const base = dark ? MD3DarkTheme : MD3LightTheme;
  const secondary = options.secondaryColor ? roleColors(options.secondaryColor, dark) : null;
  return {
    ...base,
    roundness: options.roundness ?? base.roundness,
    colors: {
      ...base.colors,
      ...(options.primaryColor
        ? { primary: options.primaryColor, onPrimary: readableOn(options.primaryColor) }
        : {}),
      ...(secondary
        ? {
            secondary: secondary.color,
            onSecondary: secondary.on,
            secondaryContainer: secondary.container,
            onSecondaryContainer: secondary.onContainer,
          }
        : {}),
      ...(dark ? options.dark : options.light),
      ...userPaperColors(colors, dark, base.colors),
    },
  };
}
