import { describe, expect, it, vi } from 'vitest';

// Le thème ne dépend que des objets de couleurs de Paper.
vi.mock('react-native-paper', () => ({
  MD3LightTheme: { dark: false, roundness: 4, colors: { primary: 'p', onPrimary: 'o' } },
  MD3DarkTheme: { dark: true, roundness: 4, colors: { primary: 'P', onPrimary: 'O' } },
}));

const { buildPaperTheme, readableOn } = await import('./theme');

describe('thème Paper', () => {
  it('applique la couleur principale avec un texte lisible dessus', () => {
    const theme = buildPaperTheme({ primaryColor: '#4f46e5' });
    expect(theme.colors.primary).toBe('#4f46e5');
    expect(theme.colors.onPrimary).toBe('#ffffff');
    expect(readableOn('#facc15')).toBe('#1c1b1f');
  });

  it('part du thème sombre et applique ses surcharges', () => {
    const theme = buildPaperTheme({ dark: { primary: '#a5b4fc' }, roundness: 12 }, true);
    expect(theme.dark).toBe(true);
    expect(theme.colors.primary).toBe('#a5b4fc');
    expect(theme.roundness).toBe(12);
  });
});
