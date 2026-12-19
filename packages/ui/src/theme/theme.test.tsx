import { act, render, screen } from '@testing-library/react';
import { theme as antdTheme } from 'antd';
import { describe, expect, it } from 'vitest';
import { setSystemDark } from '../../test/setup';
import { buildThemeConfig } from './buildTheme';
import { getThemeScript } from './script';
import { ThemeProvider, readStoredThemeMode, useThemeMode } from './ThemeProvider';

function runScript(script: string) {
  new Function(script)();
}

describe('getThemeScript (anti-flash)', () => {
  it('applique le mode mémorisé avant React', () => {
    localStorage.setItem('bnc-theme', 'dark');
    runScript(getThemeScript());
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');
  });

  it('suit le système quand rien n’est mémorisé', () => {
    setSystemDark(true);
    runScript(getThemeScript({ defaultMode: 'system' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('ignore une valeur invalide et respecte la clé personnalisée', () => {
    localStorage.setItem('my-key', 'purple');
    runScript(getThemeScript({ storageKey: 'my-key', defaultMode: 'light' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });
});

describe('buildThemeConfig', () => {
  it('traduit les options de marque en tokens antd', () => {
    const config = buildThemeConfig(
      {
        primaryColor: '#ff0000',
        borderRadius: 4,
        fontFamily: 'Inter',
        darkTokens: { colorBgLayout: '#111' },
      },
      'light',
    );
    expect(config.token).toMatchObject({
      colorPrimary: '#ff0000',
      borderRadius: 4,
      fontFamily: 'Inter',
    });
    expect(config.token).not.toHaveProperty('colorBgLayout');
    expect(config.algorithm).toEqual([antdTheme.defaultAlgorithm]);
  });

  it('utilise l’algorithme sombre et les tokens dark en mode sombre', () => {
    const config = buildThemeConfig(
      { compact: true, darkTokens: { colorBgLayout: '#111' } },
      'dark',
    );
    expect(config.algorithm).toEqual([antdTheme.darkAlgorithm, antdTheme.compactAlgorithm]);
    expect(config.token).toMatchObject({ colorBgLayout: '#111' });
  });
});

function Probe() {
  const { mode, resolvedMode, setMode } = useThemeMode();
  return (
    <div>
      <span data-testid="mode">{mode}</span>
      <span data-testid="resolved">{resolvedMode}</span>
      <button onClick={() => setMode('dark')}>dark</button>
      <button onClick={() => setMode('system')}>system</button>
    </div>
  );
}

describe('ThemeProvider', () => {
  it('démarre sur le mode par défaut puis mémorise le choix', () => {
    render(
      <ThemeProvider options={{ defaultMode: 'light' }}>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('mode').textContent).toBe('light');

    act(() => screen.getByText('dark').click());
    expect(screen.getByTestId('resolved').textContent).toBe('dark');
    expect(localStorage.getItem('bnc-theme')).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(readStoredThemeMode('bnc-theme', 'light')).toBe('dark');
  });

  it('suit les changements du système en mode system', () => {
    render(
      <ThemeProvider options={{ defaultMode: 'system' }}>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('resolved').textContent).toBe('light');
    act(() => setSystemDark(true));
    expect(screen.getByTestId('resolved').textContent).toBe('dark');
  });
});
