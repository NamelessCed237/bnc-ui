import { BncProvider } from '@bnc/ui';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import config from './bnc.config';
import { Showcase } from './Showcase';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BncProvider config={config}>
      <Showcase />
    </BncProvider>
  </StrictMode>,
);
