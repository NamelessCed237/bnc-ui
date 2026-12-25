import { defineConfig } from 'tsup';

// JS uniquement : les déclarations .d.ts sont produites par `tsc -p tsconfig.build.json`.
// Aucune dépendance au DOM ni à antd : ce code tourne aussi sous React Native.
export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'providers-rest': 'src/providers/rest.ts',
    'providers-memory': 'src/providers/memory.ts',
    'providers-refine': 'src/providers/refine.ts',
    'server-coinnective': 'src/server/coinnective.ts',
  },
  format: ['esm'],
  target: 'es2022',
  dts: false,
  sourcemap: true,
  clean: false,
  splitting: true,
  treeshake: true,
  external: [/^react(\/.*)?$/, /^dayjs(\/.*)?$/, /^@tanstack\//, /^i18next/, /^react-i18next/],
});
