import { render, type RenderResult } from '@testing-library/react';
import type { ReactNode } from 'react';
import { BncProvider } from '../app/BncProvider';
import { defineConfig } from '../app/config';
import { type DataProvider, DataRoot } from '@bncui/core';

const config = defineConfig({
  app: { name: 'Test' },
  theme: { defaultMode: 'light' },
  i18n: { defaultLocale: 'en', detectBrowserLocale: false },
});

/** Rendu dans les providers du kit (anglais, thème clair), avec un data provider facultatif. */
export function renderWithBnc(ui: ReactNode, dataProvider?: DataProvider): RenderResult {
  return render(
    <BncProvider config={config}>
      {dataProvider ? <DataRoot dataProvider={dataProvider}>{ui}</DataRoot> : ui}
    </BncProvider>,
  );
}
