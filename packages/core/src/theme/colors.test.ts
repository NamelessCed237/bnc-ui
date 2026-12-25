import { describe, expect, it } from 'vitest';
import {
  COLOR_PALETTE,
  COLOR_THEMES,
  colorShades,
  contrastRatio,
  ensureContrast,
  generateThemeColors,
  normalizeHex,
  paletteHueOf,
  parseThemeColors,
  readableOn,
} from './colors';

describe('couleurs du thème', () => {
  it('normalise les codes couleur et refuse le reste', () => {
    expect(normalizeHex('ABC')).toBe('#aabbcc');
    expect(normalizeHex(' #16A34A ')).toBe('#16a34a');
    expect(normalizeHex('#12345')).toBeNull();
    expect(normalizeHex('red')).toBeNull();
    expect(normalizeHex(undefined)).toBeNull();
  });

  it('propose des couleurs déjà lisibles sur fond clair', () => {
    const all = [
      ...COLOR_PALETTE.map((hue) => hue.color),
      ...COLOR_THEMES.flatMap((theme) => [theme.primary, theme.secondary]),
    ];
    for (const color of all) expect(ensureContrast(color, '#ffffff', 3)).toBe(color);
  });

  it('corrige une couleur illisible, sur fond clair comme sur fond sombre', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21);
    const light = ensureContrast('#ffff00', '#ffffff', 3);
    expect(contrastRatio(light, '#ffffff')).toBeGreaterThanOrEqual(3);
    const dark = ensureContrast('#000000', '#141414', 4.5);
    expect(contrastRatio(dark, '#141414')).toBeGreaterThanOrEqual(4.5);
    expect(readableOn('#facc15')).toBe('#1c1b1f');
    expect(readableOn('#4f46e5')).toBe('#ffffff');
  });

  it('calcule neuf nuances et retrouve leur teinte', () => {
    const shades = colorShades('#16a34a');
    expect(new Set(shades).size).toBe(9);
    expect(shades[4]).toBe('#16a34a');
    for (const shade of shades) expect(paletteHueOf(shade)?.name).toBe('green');
    expect(paletteHueOf('#123456')).toBeUndefined();
  });

  it('génère deux couleurs valides et différentes', () => {
    for (let i = 0; i < 50; i++) {
      const { primary, secondary } = generateThemeColors();
      expect(normalizeHex(primary)).toBe(primary);
      expect(normalizeHex(secondary)).toBe(secondary);
      expect(primary).not.toBe(secondary);
    }
  });

  it('ignore les valeurs mémorisées invalides', () => {
    expect(parseThemeColors(null)).toEqual({});
    expect(parseThemeColors('null')).toEqual({});
    expect(parseThemeColors('{oops')).toEqual({});
    expect(parseThemeColors('{"primary":"#ABC","secondary":"url(x)"}')).toEqual({
      primary: '#aabbcc',
    });
  });
});
