import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./test/setup.ts'],
    // Les tests d'intégration (antd + saisie clavier simulée) sont lents à froid, surtout sous Windows.
    testTimeout: 20_000,
  },
});
