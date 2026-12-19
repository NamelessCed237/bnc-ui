/**
 * Fichiers ajoutés par `bnc init --mobile` : une app Expo (dossier `app/`) à côté du dashboard
 * Vite, qui lit les mêmes resources, langues et données (`src/shared.ts`).
 */

/** Versions d'Expo SDK 58. Expo fixe celle de React : le web l'utilise aussi. */
export const REACT_VERSION = '19.3.0';

export function mobileDependencies(bncVersion: string) {
  return {
    '@bncui/core': bncVersion,
    '@bncui/native': bncVersion,
    '@expo/metro-runtime': '~58.0.19',
    '@expo/vector-icons': '^15.0.2',
    '@react-native-async-storage/async-storage': '2.2.0',
    expo: '~58.1.4',
    'expo-constants': '~58.0.16',
    'expo-font': '~58.0.12',
    'expo-linking': '~58.0.17',
    'expo-localization': '~58.0.5',
    'expo-router': '~58.1.1',
    'expo-splash-screen': '~58.0.15',
    'expo-status-bar': '~58.0.6',
    react: REACT_VERSION,
    'react-dom': REACT_VERSION,
    'react-native': '0.88.2',
    'react-native-gesture-handler': '~3.3.0',
    'react-native-paper': '^5.15.5',
    'react-native-reanimated': '4.7.1',
    'react-native-safe-area-context': '~5.11.1',
    'react-native-screens': '~4.31.0',
    'react-native-web': '~0.21.4',
    'react-native-worklets': '0.13.3',
  };
}

/** Scripts ajoutés au package.json (sans remplacer ceux du projet). */
export const mobileScripts = {
  mobile: 'expo start',
  android: 'expo start --android',
  ios: 'expo start --ios',
  'mobile:web': 'expo start --web',
};

/** Un seul tsconfig pour le web (Vite) et le mobile (Expo). */
export const mobileTsconfig = `{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "types": ["vite/client"],
    "strict": true,
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "skipLibCheck": true
  },
  "include": ["src", "app", "vite.config.ts"]
}
`;

export function appJson(appName: string, slug: string): string {
  const id = slug.replace(/[^a-z0-9]/g, '') || 'bncapp';
  return `${JSON.stringify(
    {
      expo: {
        name: appName,
        slug,
        scheme: id,
        version: '1.0.0',
        orientation: 'default',
        userInterfaceStyle: 'automatic',
        newArchEnabled: true,
        ios: { supportsTablet: true, bundleIdentifier: `com.example.${id}` },
        android: { package: `com.example.${id}`, edgeToEdgeEnabled: true },
        web: { bundler: 'metro', output: 'single' },
        plugins: ['expo-router', 'expo-localization'],
        extra: { supportsRTL: true },
      },
    },
    null,
    2,
  )}\n`;
}

/** Lignes ajoutées au .gitignore : fichiers générés par Expo. */
export const mobileGitignore = ['.expo/', 'expo-env.d.ts', 'android/', 'ios/', 'web-build/'];

/** Configuration commune : ce que le web et le mobile partagent. */
export function sharedFile(appName: string, locale: string): string {
  const fallback = locale === 'en' ? 'fr' : 'en';
  return `import { defineCoreConfig } from '@bncui/core';
import en from './locales/en';
import fr from './locales/fr';
import { resources } from './resources';

// Écrit une fois pour le web (bnc.config.tsx) et le mobile (native.config.ts).
// Ce fichier et ceux qu'il importe ne doivent dépendre ni d'Ant Design ni de React Native :
// les resources importent '@bncui/core' et leurs icônes sont des noms (ex. 'shopping').
export const sharedConfig = defineCoreConfig({
  app: { name: '${appName.replace(/'/g, "\\'")}' },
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

/** bnc.config.tsx du web, construit sur la configuration commune. */
export function webConfigFile(storageKey: string): string {
  return `import { defineConfig } from '@bncui/ui';
import { memoryDataProvider } from '@bncui/ui/providers/memory';
import { reactRouter } from '@bncui/ui/router/react-router';
import { seed } from './data/seed';
import { sharedConfig } from './shared';
import { theme } from './theme';

// Resources et langues viennent de shared.ts, comme pour le mobile.
// Ici, seulement ce qui est propre au web : thème Ant Design, routes, pages, données.
export default defineConfig({
  ...sharedConfig,
  theme,
  router: reactRouter(),
  // Données gardées dans le navigateur, pour démarrer sans backend. Avec une API REST :
  //   import { restDataProvider } from '@bncui/ui/providers/rest';
  //   dataProvider: restDataProvider({ apiUrl: import.meta.env.VITE_API_URL }),
  dataProvider: memoryDataProvider(seed, { persistKey: '${storageKey}' }),
  // Connexion et rôles : ajouter un authProvider (voir le README de @bncui/ui).
});
`;
}

export const nativeConfigFile = `import { defineNativeConfig, nativeStorage } from '@bncui/native';
import { memoryDataProvider } from '@bncui/native/providers/memory';
import { seed } from './data/seed';
import { sharedConfig } from './shared';
import { theme } from './theme';

// Resources et langues viennent de shared.ts, comme pour le web.
// Ici, seulement ce qui est propre au mobile : thème Paper, stockage de l'app, données.
export const config = defineNativeConfig({
  ...sharedConfig,
  storage: nativeStorage(),
  theme: { primaryColor: theme.primaryColor, defaultMode: theme.defaultMode },
  // Données en mémoire, remises à zéro à chaque lancement. Avec une API REST :
  //   import { restDataProvider } from '@bncui/native/providers/rest';
  //   dataProvider: restDataProvider({ apiUrl: process.env.EXPO_PUBLIC_API_URL! }),
  dataProvider: memoryDataProvider(seed),
  // Connexion et rôles : le même authProvider que le web (voir le README de @bncui/native).
});
`;

/** Écrans Expo Router : tous fournis par @bncui/native, à remplacer un par un si besoin. */
export const mobileRoutes: Record<string, string> = {
  'app/_layout.tsx': `import { BncNativeApp } from '@bncui/native';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { config } from '../src/native.config';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <BncNativeApp config={config}>
        <StatusBar style="auto" />
        <Slot />
      </BncNativeApp>
    </GestureHandlerRootView>
  );
}
`,
  'app/login.tsx': `// Utilisée seulement quand un authProvider est configuré.
export { LoginScreen as default } from '@bncui/native';
`,
  'app/(app)/_layout.tsx': `// Tiroir de navigation construit depuis les resources (et leurs droits).
export { BncDrawerLayout as default } from '@bncui/native/drawer';
`,
  'app/(app)/index.tsx': `export { HomeScreen as default } from '@bncui/native';
`,
  'app/(app)/settings.tsx': `export { SettingsScreen as default } from '@bncui/native';
`,
  'app/(app)/[resource]/index.tsx': `// Liste de n'importe quelle resource : /contacts, /products…
export { ResourceListScreen as default } from '@bncui/native';
`,
  'app/(app)/[resource]/create.tsx': `import { ResourceFormScreen } from '@bncui/native';

export default function Create() {
  return <ResourceFormScreen action="create" />;
}
`,
  'app/(app)/[resource]/[id]/index.tsx': `export { ResourceShowScreen as default } from '@bncui/native';
`,
  'app/(app)/[resource]/[id]/edit.tsx': `import { ResourceFormScreen } from '@bncui/native';

export default function Edit() {
  return <ResourceFormScreen action="edit" />;
}
`,
};
