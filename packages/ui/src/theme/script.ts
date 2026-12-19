// Ce fichier ne dépend ni de React ni d'antd : il est importé par le plugin Vite (côté Node).

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedThemeMode = 'light' | 'dark';

export const DEFAULT_THEME_STORAGE_KEY = 'bnc-theme';
export const THEME_MODES: readonly ThemeMode[] = ['light', 'dark', 'system'];

export interface ThemeBackgrounds {
  light?: { background: string; color: string };
  dark?: { background: string; color: string };
}

export interface ThemeScriptOptions {
  /** Clé localStorage où le choix est mémorisé. */
  storageKey?: string;
  /** Mode utilisé tant que l'utilisateur n'a rien choisi. */
  defaultMode?: ThemeMode;
  /** Couleurs du fond affiché avant le montage de React. */
  backgrounds?: ThemeBackgrounds;
}

// Valeurs par défaut des tokens antd colorBgLayout / colorText, en light et en dark.
const DEFAULT_BACKGROUNDS: Required<ThemeBackgrounds> = {
  light: { background: '#f5f5f5', color: 'rgba(0, 0, 0, 0.88)' },
  dark: { background: '#000000', color: 'rgba(255, 255, 255, 0.85)' },
};

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system';
}

/**
 * Script inline à placer en tout début de <head>. Il applique le thème mémorisé
 * avant le premier rendu, ce qui évite le flash de mauvais thème.
 */
export function getThemeScript(options: ThemeScriptOptions = {}): string {
  const key = JSON.stringify(options.storageKey ?? DEFAULT_THEME_STORAGE_KEY);
  const fallback = JSON.stringify(options.defaultMode ?? 'system');
  return `(function(){try{var m=localStorage.getItem(${key});if(m!=="light"&&m!=="dark"&&m!=="system")m=${fallback};var r=m==="system"?(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):m;var e=document.documentElement;e.setAttribute("data-theme",r);e.style.colorScheme=r;}catch(_){}})();`;
}

/** CSS minimal appliqué avant le montage de React, selon l'attribut data-theme. */
export function getThemeCss(options: ThemeScriptOptions = {}): string {
  const light = options.backgrounds?.light ?? DEFAULT_BACKGROUNDS.light;
  const dark = options.backgrounds?.dark ?? DEFAULT_BACKGROUNDS.dark;
  return [
    `html[data-theme="light"],html[data-theme="light"] body{background:${light.background};color:${light.color};}`,
    `html[data-theme="dark"],html[data-theme="dark"] body{background:${dark.background};color:${dark.color};}`,
    'body{margin:0;}',
  ].join('');
}
