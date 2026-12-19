import { BncApp } from '@bncui/ui';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import config from './bnc.config';

// Sans VITE_API_URL, le playground répond avec son faux backend (MSW, données dans le navigateur).
async function startMocks() {
  if (import.meta.env.VITE_API_URL) return;
  const [{ network }, { handlers }] = await Promise.all([
    import('virtual:msw'),
    import('./mocks/handlers'),
  ]);
  network.configure({ handlers, onUnhandledFrame: 'bypass' });
  await network.enable();
}

void startMocks().then(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <BncApp config={config} />
    </StrictMode>,
  ),
);
