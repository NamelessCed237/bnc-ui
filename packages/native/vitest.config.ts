import { defineConfig } from 'vitest/config';

// Tests de la logique sans interface (stockage). Les écrans sont vérifiés dans l'app Expo.
export default defineConfig({
  test: { environment: 'node', globals: true },
});
