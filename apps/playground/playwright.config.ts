import { defineConfig, devices } from '@playwright/test';

// Build de production servi par `vite preview` : pas de rechargement dû à l'optimiseur de Vite.
const PORT = 4173;

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'fr-FR',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      // PW_CHANNEL=msedge ou chrome : utilise un navigateur déjà installé au lieu de Chromium.
      use: { ...devices['Desktop Chrome'], locale: 'fr-FR', channel: process.env.PW_CHANNEL },
    },
  ],
  webServer: {
    command: `pnpm exec vite build && pnpm exec vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
});
