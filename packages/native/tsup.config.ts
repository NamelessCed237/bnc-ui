import { defineConfig } from 'tsup';

// JS uniquement : les déclarations .d.ts sont produites par `tsc -p tsconfig.build.json`.
// Toutes les dépendances restent externes : l'app Expo les fournit (une seule copie de React).
export default defineConfig({
  entry: {
    index: 'src/index.ts',
    drawer: 'src/drawer.tsx',
    'providers-rest': 'src/providers/rest.ts',
    'providers-memory': 'src/providers/memory.ts',
    'providers-refine': 'src/providers/refine.ts',
  },
  format: ['esm'],
  target: 'es2022',
  dts: false,
  sourcemap: true,
  clean: false,
  splitting: true,
  treeshake: true,
  external: [/^[^./]/],
});
