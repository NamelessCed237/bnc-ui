import { contrastRatio } from '@bncui/core';
import { describe, expect, it, vi } from 'vitest';

// Le thème ne dépend que des objets de couleurs de Paper.
vi.mock('react-native-paper', () => ({
  MD3LightTheme: { dark: false, roundness: 4, colors: { primary: 'p', onPrimary: 'o' } },
  MD3DarkTheme: { dark: true, roundness: 4, colors: { primary: 'P', onPrimary: 'O' } },
}));

const { buildPaperTheme } = await import('./theme');

describe('thème Paper', () => {
  it('applique la couleur principale avec un texte lisible dessus', () => {
    const theme = buildPaperTheme({ primaryColor: '#4f46e5' });
    expect(theme.colors.primary).toBe('#4f46e5');
    expect(theme.colors.onPrimary).toBe('#ffffff');
  });

  it('part du thème sombre et applique ses surcharges', () => {
    const theme = buildPaperTheme({ dark: { primary: '#a5b4fc' }, roundness: 12 }, true);
    expect(theme.dark).toBe(true);
    expect(theme.colors.primary).toBe('#a5b4fc');
    expect(theme.roundness).toBe(12);
  });

  it("donne la priorité aux couleurs de l'utilisateur et les garde lisibles", () => {
    const options = { primaryColor: '#4f46e5', dark: { primary: '#a5b4fc' } };
    const light = buildPaperTheme(options, false, { primary: '#16a34a', secondary: '#db2777' });
    expect(light.colors.primary).toBe('#16a34a');
    expect(light.colors.secondary).toBe('#db2777');
    const dark = buildPaperTheme(options, true, { primary: '#000000' });
    expect(contrastRatio(dark.colors.primary, '#1c1b1f')).toBeGreaterThan(4.5);
    expect(contrastRatio(dark.colors.primary, dark.colors.onPrimary)).toBeGreaterThan(3);
    expect(dark.colors.secondaryContainer).toBeDefined();
  });
});
