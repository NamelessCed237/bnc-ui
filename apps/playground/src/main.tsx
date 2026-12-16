import { BncApp } from '@bnc/ui';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import config from './bnc.config';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BncApp config={config} />
  </StrictMode>,
);
