import { defineConfig } from 'tsup';

// JS uniquement : les déclarations .d.ts sont produites par `tsc -p tsconfig.build.json`.
export default defineConfig({
  entry: {
    index: 'src/index.ts',
    vite: 'src/vite.ts',
    'router-react-router': 'src/router/react-router.tsx',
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
  // Les peerDependencies (et leurs sous-chemins comme antd/locale/fr_FR) restent externes.
  external: [
    /^antd(\/.*)?$/,
    /^dayjs(\/.*)?$/,
    /^react(\/.*)?$/,
    /^react-dom(\/.*)?$/,
    /^@tanstack\//,
    /^@bncui\/core/,
  ],
});
