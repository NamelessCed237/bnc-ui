import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const here = dirname(fileURLToPath(import.meta.url));
const moduleOf = (name: string) => resolve(here, 'node_modules', name, 'lib/module/index.js');

// Les balises sont rendues par react-native-web dans jsdom : leur comportement est testé, pas
// l'affichage natif d'iOS ou d'Android (à vérifier dans l'app Expo).
export default defineConfig({
  resolve: {
    // Comme Expo web : les fichiers `.web.*` passent avant les autres.
    extensions: ['.web.tsx', '.web.ts', '.web.js', '.mjs', '.js', '.ts', '.jsx', '.tsx', '.json'],
    alias: [
      { find: /^react-native$/, replacement: 'react-native-web' },
      // Versions ES modules : leurs imports de `react-native` passent par l'alias ci-dessus.
      { find: /^react-native-paper$/, replacement: moduleOf('react-native-paper') },
      {
        find: /^react-native-safe-area-context$/,
        replacement: moduleOf('react-native-safe-area-context'),
      },
      // Icônes remplacées : leurs polices dépendent d'Expo.
      {
        find: /^(.*\/MaterialCommunityIcons?)$/,
        replacement: resolve(here, 'test/icons.tsx'),
      },
    ],
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./test/setup.ts'],
    testTimeout: 20_000,
    server: { deps: { inline: [/react-native-paper/, /react-native-safe-area-context/] } },
  },
});
