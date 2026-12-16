import type { Plugin } from 'vite';
import { getThemeCss, getThemeScript, type ThemeScriptOptions } from './theme/script';

export interface BncVitePluginOptions {
  /**
   * Mêmes valeurs que `theme` dans bnc.config.ts (storageKey, defaultMode, backgrounds).
   * Le plus simple : un fichier `theme.ts` importé à la fois ici et dans bnc.config.ts.
   */
  theme?: ThemeScriptOptions;
}

/** Plugin Vite : injecte le script anti-flash du thème dans le <head> de index.html (exécuté avant le rendu du <body>). */
export function bnc(options: BncVitePluginOptions = {}): Plugin {
  return {
    name: 'bnc-ui',
    transformIndexHtml: {
      order: 'pre',
      handler() {
        return [
          {
            tag: 'style',
            attrs: { 'data-bnc-theme': '' },
            children: getThemeCss(options.theme),
            injectTo: 'head',
          },
          { tag: 'script', children: getThemeScript(options.theme), injectTo: 'head' },
        ];
      },
    },
  };
}
