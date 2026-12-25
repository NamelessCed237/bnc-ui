import { contrastRatio } from '@bncui/core';
import { fireEvent, render, screen } from '@testing-library/react';
import { theme as antdTheme } from 'antd';
import { describe, expect, it } from 'vitest';
import { BncProvider } from '../app/BncProvider';
import { defineConfig } from '../app/config';
import { renderWithBnc } from '../test-utils/render';
import { buildThemeConfig } from '../theme/buildTheme';
import { ThemeCustomizer } from './ThemeCustomizer';

const KEY = 'bnc-theme-colors';
const stored = () => JSON.parse(localStorage.getItem(KEY) ?? '{}') as unknown;

function Tokens() {
  const { token } = antdTheme.useToken();
  return <output>{`${token.colorPrimary} ${token.colorLink}`}</output>;
}
const page = (
  <>
    <ThemeCustomizer />
    <Tokens />
  </>
);
const tokens = () => screen.getByRole('status').textContent;

describe('ThemeCustomizer', () => {
  it('applique et mémorise un thème prêt à l’emploi, puis revient aux couleurs du projet', () => {
    renderWithBnc(page);
    const initial = tokens();
    fireEvent.click(screen.getByRole('button', { name: 'Forest' }));
    expect(tokens()).toBe('#16a34a #b98504');
    expect(stored()).toEqual({ primary: '#16a34a', secondary: '#b98504' });
    fireEvent.click(screen.getByRole('button', { name: /Default colors/ }));
    expect(tokens()).toBe(initial);
    expect(stored()).toEqual({});
  });

  it('choisit séparément la couleur principale et la secondaire dans la palette', () => {
    renderWithBnc(page);
    fireEvent.click(screen.getByRole('button', { name: 'Red' }));
    fireEvent.click(screen.getByRole('radio', { name: /Secondary/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Teal' }));
    expect(tokens()).toBe('#dc2626 #0d9488');
    expect(screen.getByRole('button', { name: 'Teal' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('génère un thème et relit le choix mémorisé', () => {
    const { unmount } = renderWithBnc(page);
    fireEvent.click(screen.getByRole('button', { name: /Generate a theme/ }));
    const generated = tokens();
    expect(stored()).toHaveProperty('primary');
    unmount();
    renderWithBnc(page);
    expect(tokens()).toBe(generated);
  });

  it('disparaît et ignore le choix mémorisé avec userColors: false', () => {
    localStorage.setItem(KEY, '{"primary":"#dc2626"}');
    const config = defineConfig({
      app: { name: 'Test' },
      theme: { defaultMode: 'light', primaryColor: '#4f46e5', userColors: false },
      i18n: { defaultLocale: 'en', detectBrowserLocale: false },
    });
    render(<BncProvider config={config}>{page}</BncProvider>);
    expect(screen.queryByText('Generate a theme')).toBeNull();
    expect(tokens()).toMatch(/^#4f46e5 /);
  });

  it('garde les couleurs extrêmes lisibles dans les deux modes', () => {
    for (const color of ['#ffff00', '#ffffff', '#000000', '#000080']) {
      for (const mode of ['light', 'dark'] as const) {
        const config = buildThemeConfig({}, mode, { primary: color });
        const { colorPrimary } = antdTheme.getDesignToken(config);
        expect(contrastRatio(colorPrimary, '#ffffff')).toBeGreaterThanOrEqual(3);
        expect(
          contrastRatio(colorPrimary, mode === 'dark' ? '#141414' : '#ffffff'),
        ).toBeGreaterThanOrEqual(3);
      }
    }
  });
});
