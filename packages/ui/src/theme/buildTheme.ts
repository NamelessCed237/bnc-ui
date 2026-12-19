import { theme as antdTheme, type ThemeConfig } from 'antd';
import type { ResolvedThemeMode, ThemeBackgrounds, ThemeMode } from './script';

type Tokens = NonNullable<ThemeConfig['token']>;

export interface ThemeOptions {
  /** Couleur principale de la marque (token colorPrimary). */
  primaryColor?: string;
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

export function buildThemeConfig(options: ThemeOptions, mode: ResolvedThemeMode): ThemeConfig {
  const algorithm = [mode === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm];
  if (options.compact) algorithm.push(antdTheme.compactAlgorithm);

  const token: Tokens = {
    ...(options.primaryColor ? { colorPrimary: options.primaryColor } : {}),
    ...(options.borderRadius !== undefined ? { borderRadius: options.borderRadius } : {}),
    ...(options.fontFamily ? { fontFamily: options.fontFamily } : {}),
    ...options.tokens,
    ...(mode === 'dark' ? options.darkTokens : {}),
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
