import { ensureContrast, type ColorTheme, type ThemeColors } from '@bncui/core';
import { theme as antdTheme, type ThemeConfig } from 'antd';
import type { ResolvedThemeMode, ThemeBackgrounds, ThemeMode } from './script';

type Tokens = NonNullable<ThemeConfig['token']>;

export interface ThemeOptions {
  /** Couleur principale de la marque (token colorPrimary). */
  primaryColor?: string;
  /** Couleur secondaire : liens et éléments mis en avant (tokens colorLink et colorInfo). */
  secondaryColor?: string;
  /** L'utilisateur peut choisir ses couleurs dans les paramètres. Défaut : true. */
  userColors?: boolean;
  /** Thèmes prêts à l'emploi proposés à l'utilisateur. Défaut : COLOR_THEMES. */
  colorThemes?: readonly ColorTheme[];
  /** Rayon des coins en px (token borderRadius). */
  borderRadius?: number;
  /** Police principale (token fontFamily). */
  fontFamily?: string;
  /** Mode initial tant que l'utilisateur n'a rien choisi. Défaut : 'system'. */
  defaultMode?: ThemeMode;
  /** Interface plus dense (algorithme compact d'antd). */
  compact?: boolean;
  /** Tokens antd supplémentaires, appliqués dans les deux modes. */
  tokens?: Tokens;
  /** Tokens appliqués seulement en mode sombre. */
  darkTokens?: Tokens;
  /** Surcharges par composant antd. */
  components?: ThemeConfig['components'];
  /** Clé localStorage du choix de thème. Défaut : 'bnc-theme'. */
  storageKey?: string;
  /** Fond affiché avant le montage de React (doit correspondre au plugin Vite). */
  backgrounds?: ThemeBackgrounds;
}

/** Ajuste une couleur choisie par l'utilisateur : lisible sur le fond, et sous un texte blanc. */
function readableColor(color: string, mode: ResolvedThemeMode): string {
  const onBackground = mode === 'dark' ? ensureContrast(color, '#141414', 4.5) : color;
  return ensureContrast(onBackground, '#ffffff', 3);
}

const secondaryTokens = (color: string): Tokens => ({ colorInfo: color, colorLink: color });

/** `colors` : couleurs choisies par l'utilisateur, prioritaires sur celles du projet. */
export function buildThemeConfig(
  options: ThemeOptions,
  mode: ResolvedThemeMode,
  colors: ThemeColors = {},
): ThemeConfig {
  const algorithm = [mode === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm];
  if (options.compact) algorithm.push(antdTheme.compactAlgorithm);

  const token: Tokens = {
    ...(options.primaryColor ? { colorPrimary: options.primaryColor } : {}),
    ...(options.secondaryColor ? secondaryTokens(options.secondaryColor) : {}),
    ...(options.borderRadius !== undefined ? { borderRadius: options.borderRadius } : {}),
    ...(options.fontFamily ? { fontFamily: options.fontFamily } : {}),
    ...options.tokens,
    ...(mode === 'dark' ? options.darkTokens : {}),
    ...(colors.primary ? { colorPrimary: readableColor(colors.primary, mode) } : {}),
    ...(colors.secondary ? secondaryTokens(readableColor(colors.secondary, mode)) : {}),
  };

  // En sombre, antd garde la couleur principale pour le texte de l'élément de menu sélectionné :
  // avec une couleur de marque foncée, il devient illisible sur son fond. Texte clair par défaut,
  // surchargeable via theme.components.Menu.
  const components: ThemeConfig['components'] =
    mode === 'dark'
      ? {
          ...options.components,
          Menu: { itemSelectedColor: 'rgba(255, 255, 255, 0.95)', ...options.components?.Menu },
        }
      : options.components;

  return {
    algorithm,
    token,
    ...(components ? { components } : {}),
  };
}
