import type { ThemeOptions } from '@bncui/ui';

// Importé par bnc.config.ts ET par vite.config.ts (script anti-flash) : un seul endroit à modifier.
// Ce fichier doit rester un objet simple, sans import de composant.
export const theme = {
  primaryColor: '#4f46e5',
  borderRadius: 10,
  fontFamily: "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  defaultMode: 'system',
} satisfies ThemeOptions;
