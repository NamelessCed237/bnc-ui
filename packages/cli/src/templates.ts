/** Fichiers créés par `bnc init`. Ils appartiennent ensuite au projet : la CLI ne les réécrit jamais. */

/** Marqueurs où `make:resource` ajoute ses lignes. */
export const MARKERS = {
  imports: 'bnc:imports',
  resources: 'bnc:resources',
} as const;

/** Versions installées par `init`. @bncui/ui et @bncui/cli suivent la version de la CLI. */
export function dependencies(uiVersion: string) {
  return {
    '@ant-design/icons': '^6.3.4',
    '@bncui/ui': uiVersion,
    '@tanstack/react-query': '^5.108.7',
    antd: '^6.7.4',
    dayjs: '^1.11.23',
    i18next: '^27.2.13',
    react: '^19.3.1',
    'react-dom': '^19.3.1',
    'react-i18next': '^18.0.3',
    'react-router': '^8.5.4',
  };
}

export function devDependencies(cliVersion: string) {
  return {
    '@bncui/cli': cliVersion,
    '@types/react': '^19.3.4',
    '@types/react-dom': '^19.3.0',
    '@vitejs/plugin-react': '^6.3.1',
    typescript: '~6.0.3',
    vite: '^8.4.4',
  };
}

export function packageJson(name: string): string {
  return `${JSON.stringify(
    {
      name,
      private: true,
      version: '0.0.0',
      type: 'module',
      scripts: {
        dev: 'vite',
        build: 'tsc --noEmit && vite build',
        preview: 'vite preview',
      },
    },
    null,
    2,
  )}\n`;
}

export function indexHtml(title: string, lang: string): string {
  return `<!doctype html>
<html lang="${lang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`;
}

export const tsconfig = `{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "types": ["vite/client"],
    "strict": true,
    "noEmit": true,
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "verbatimModuleSyntax": true,
    "skipLibCheck": true
  },
  "include": ["src", "vite.config.ts"]
}
`;

export const viteConfig = `import { bnc } from '@bncui/ui/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { theme } from './src/theme.ts';

export default defineConfig({
  // bnc() pose le thème avant le premier rendu : pas de flash clair en mode sombre.
  plugins: [react(), bnc({ theme })],
});
`;

/** Lignes à ajouter à un vite.config existant. */
export const vitePluginImports = [
  "import { bnc } from '@bncui/ui/vite';",
  "import { theme } from './src/theme.ts';",
];

export const themeFile = `import type { ThemeOptions } from '@bncui/ui';

// Importé par bnc.config.tsx et par vite.config.ts (script anti-flash) : un seul endroit à modifier.
// Ce fichier doit rester un objet simple, sans import de composant.
export const theme = {
  primaryColor: '#4f46e5',
  borderRadius: 8,
  defaultMode: 'system',
} satisfies ThemeOptions;
`;

export const mainFile = `import { BncApp } from '@bncui/ui';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import config from './bnc.config';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BncApp config={config} />
  </StrictMode>,
);
`;

export function configFile(appName: string, locale: string, storageKey: string): string {
  const fallback = locale === 'en' ? 'fr' : 'en';
  return `import { defineConfig } from '@bncui/ui';
import { memoryDataProvider } from '@bncui/ui/providers/memory';
import { reactRouter } from '@bncui/ui/router/react-router';
import { seed } from './data/seed';
import en from './locales/en';
import fr from './locales/fr';
import { resources } from './resources';
import { theme } from './theme';

export default defineConfig({
  app: { name: '${appName.replace(/'/g, "\\'")}' },
  theme,
  router: reactRouter(),
  // Données gardées dans le navigateur, pour démarrer sans backend. Avec une API REST :
  //   import { restDataProvider } from '@bncui/ui/providers/rest';
  //   dataProvider: restDataProvider({ apiUrl: import.meta.env.VITE_API_URL }),
  dataProvider: memoryDataProvider(seed, { persistKey: '${storageKey}' }),
  // Connexion et rôles : ajouter un authProvider (voir le README de @bncui/ui).
  resources,
  i18n: {
    defaultLocale: '${locale}',
    fallbackLocale: '${fallback}',
    locales: {
      fr: { messages: fr },
      en: { messages: en },
    },
  },
});
`;
}

/** @param from '@bncui/core' quand les resources servent aussi au mobile. */
export const resourcesIndex = (from = '@bncui/ui') => `import type { AnyResource } from '${from}';
// ${MARKERS.imports} : \`bnc make:resource\` ajoute ses imports au-dessus de cette ligne.

export const resources: AnyResource[] = [
  // ${MARKERS.resources} : et ses resources au-dessus de celle-ci.
];
`;

export function localeFile(lang: 'fr' | 'en', from = '@bncui/ui'): string {
  const comment =
    lang === 'fr'
      ? '// Traductions du projet, ajoutées à celles du package.'
      : "// Project translations, added to the package's own.";
  return `import { defineMessages } from '${from}';

${comment}
export default defineMessages({
  resources: {
    // ${MARKERS.resources}
  },
});
`;
}

export function seedFile(tables: Record<string, object[]>): string {
  return `// Données de départ du dataProvider en mémoire (bnc.config.tsx). Inutile avec une vraie API.
// Elles sont copiées dans le navigateur au premier lancement ; vider le localStorage pour repartir d'ici.
export const seed: Record<string, object[]> = ${JSON.stringify(tables, null, 2)};
`;
}

/** Resource d'exemple créée par `init` (désactivable avec --no-example). */
export const example = {
  name: 'contacts',
  icon: 'TeamOutlined',
  /** Même icône, en nom neutre (projet web et mobile). */
  sharedIcon: 'account-group',
  fields: [
    'name:text:required:sortable:searchable',
    'email:email:searchable',
    'company:text',
    'status:select=lead|customer|inactive:required',
    'createdAt:date',
  ],
  texts: {
    fr: {
      label: 'Contacts',
      fields: {
        name: 'Nom',
        email: 'E-mail',
        company: 'Entreprise',
        status: 'Statut',
        createdAt: 'Créé le',
      },
      options: { status: { lead: 'Prospect', customer: 'Client', inactive: 'Inactif' } },
    },
    en: { label: 'Contacts' },
  },
  rows: [
    ['Camille Martin', 'camille@exemple.fr', 'Atelier Martin', 'customer', '2026-09-02'],
    ['Lucas Bernard', 'lucas@exemple.fr', 'Bernard & Fils', 'lead', '2026-09-15'],
    ['Inès Petit', 'ines@exemple.fr', 'Studio Petit', 'customer', '2026-10-01'],
    ['Hugo Moreau', 'hugo@exemple.fr', 'Moreau Conseil', 'inactive', '2026-10-20'],
    ['Léa Fournier', 'lea@exemple.fr', 'Fournier Bio', 'lead', '2026-11-08'],
  ].map(([name, email, company, status, createdAt], index) => ({
    id: index + 1,
    name,
    email,
    company,
    status,
    createdAt,
  })),
};
