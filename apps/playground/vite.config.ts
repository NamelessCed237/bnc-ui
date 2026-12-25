import { bnc } from '@bncui/ui/vite';
import react from '@vitejs/plugin-react';
import { msw } from 'msw/vite';
import { defineConfig } from 'vite';
import { theme } from './src/theme.ts';

export default defineConfig({
  plugins: [react(), bnc({ theme }), msw()],
  server: {
    // Paiements réels de test : apps/payment-server, à la même adresse que la page.
    proxy: {
      '/payments-api': {
        target: 'http://127.0.0.1:4010',
        rewrite: (path) => path.replace(/^\/payments-api/, '/api/payments'),
      },
    },
  },
  resolve: {
    // Une seule copie de chaque peerDependency, même si le package est lié depuis le monorepo.
    dedupe: [
      '@bncui/core',
      'react',
      'react-dom',
      'antd',
      '@ant-design/icons',
      'dayjs',
      'i18next',
      'react-i18next',
      '@tanstack/react-query',
    ],
  },
});
