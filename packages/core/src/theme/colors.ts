// Couleurs choisies par l'utilisateur : palette, thèmes prêts à l'emploi, calculs de contraste.
// Commun au web et au mobile ; chaque plateforme traduit ces couleurs dans son propre thème.

/** Couleurs choisies par l'utilisateur, au format '#rrggbb'. Absente : celle du projet. */
export interface ThemeColors {
  primary?: string;
  secondary?: string;
}

export type ThemeColorRole = keyof ThemeColors;

/** Thème prêt à l'emploi. */
export interface ColorTheme {
  /** Nom affiché : clé de traduction ou texte. */
  label: string;
  primary: string;
  secondary: string;
}

/** Teintes de la palette. Le nom se traduit par `theme.hues.<name>`. */
export const COLOR_PALETTE: readonly { name: string; color: string }[] = [
  { name: 'red', color: '#dc2626' },
  { name: 'orange', color: '#ea580c' },
  { name: 'amber', color: '#d97706' },
  { name: 'yellow', color: '#b98504' },
  { name: 'lime', color: '#619b0c' },
  { name: 'green', color: '#16a34a' },
  { name: 'emerald', color: '#059669' },
  { name: 'teal', color: '#0d9488' },
  { name: 'cyan', color: '#0891b2' },
  { name: 'sky', color: '#0284c7' },
  { name: 'blue', color: '#2563eb' },
  { name: 'indigo', color: '#4f46e5' },
  { name: 'violet', color: '#7c3aed' },
  { name: 'purple', color: '#9333ea' },
  { name: 'fuchsia', color: '#c026d3' },
  { name: 'pink', color: '#db2777' },
  { name: 'rose', color: '#e11d48' },
  { name: 'slate', color: '#475569' },
];

export const COLOR_THEMES: readonly ColorTheme[] = [
  { label: 'theme.presets.ocean', primary: '#0284c7', secondary: '#0d9488' },
  { label: 'theme.presets.forest', primary: '#16a34a', secondary: '#b98504' },
  { label: 'theme.presets.sunset', primary: '#ea580c', secondary: '#db2777' },
  { label: 'theme.presets.lavender', primary: '#7c3aed', secondary: '#0891b2' },
  { label: 'theme.presets.cherry', primary: '#e11d48', secondary: '#475569' },
  { label: 'theme.presets.night', primary: '#4f46e5', secondary: '#c026d3' },
  { label: 'theme.presets.earth', primary: '#92400e', secondary: '#619b0c' },
  { label: 'theme.presets.graphite', primary: '#475569', secondary: '#2563eb' },
];

/** '#rrggbb' en minuscules depuis 'abc', '#ABC' ou 'aabbcc', ou null si ce n'est pas une couleur. */
export function normalizeHex(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const hex = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim())?.[1]?.toLowerCase();
  if (!hex) return null;
  return `#${hex.length === 3 ? [...hex].map((char) => char + char).join('') : hex}`;
}

function channels(color: string): [number, number, number] {
  const hex = normalizeHex(color) ?? '#000000';
  return [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16)) as [
    number,
    number,
    number,
  ];
}

const toHex = (rgb: number[]) =>
  `#${rgb.map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`;

/** Mélange deux couleurs ; `amount` est la part de la seconde, de 0 à 1. */
export function mixColors(color: string, other: string, amount: number): string {
  const target = channels(other);
  return toHex(
    channels(color).map((channel, index) => channel + (target[index]! - channel) * amount),
  );
}

function luminance(color: string): number {
  const [r, g, b] = channels(color).map((value) => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contraste WCAG entre deux couleurs, de 1 à 21. */
export function contrastRatio(a: string, b: string): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [number, number];
  return (high + 0.05) / (low + 0.05);
}

/** Texte lisible (blanc ou presque noir) sur une couleur de fond '#rrggbb'. */
export function readableOn(color: string): string {
  if (!normalizeHex(color)) return '#ffffff';
  return contrastRatio(color, '#ffffff') < 3 ? '#1c1b1f' : '#ffffff';
}

/** Fonce ou éclaircit une couleur, juste assez pour qu'elle se distingue du fond. */
export function ensureContrast(color: string, background: string, ratio: number): string {
  const target = luminance(background) > 0.18 ? '#000000' : '#ffffff';
  for (let amount = 0; amount < 1; amount += 0.02) {
    const candidate = mixColors(color, target, amount);
    if (contrastRatio(candidate, background) >= ratio) return candidate;
  }
  return target;
}

/** Neuf nuances d'une couleur, de la plus claire à la plus foncée ; la couleur est au milieu. */
export function colorShades(color: string): string[] {
  return [
    ...[0.75, 0.55, 0.35, 0.15].map((amount) => mixColors(color, '#ffffff', amount)),
    mixColors(color, color, 0),
    ...[0.15, 0.3, 0.45, 0.6].map((amount) => mixColors(color, '#000000', amount)),
  ];
}

/** Teinte de la palette dont vient cette couleur, si elle en vient. */
export function paletteHueOf(color: string): (typeof COLOR_PALETTE)[number] | undefined {
  return COLOR_PALETTE.find((hue) => colorShades(hue.color).includes(color));
}

function hslToHex(hue: number, saturation: number, lightness: number): string {
  const a = saturation * Math.min(lightness, 1 - lightness);
  return toHex(
    [0, 8, 4].map((n) => {
      const k = (n + hue / 30) % 12;
      return 255 * (lightness - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
    }),
  );
}

/** Invente un thème : une couleur au hasard et une seconde qui s'accorde avec elle. */
export function generateThemeColors(random: () => number = Math.random): Required<ThemeColors> {
  const hue = random() * 360;
  const offsets = [40, 150, 180, 210, 320];
  const offset = offsets[Math.floor(random() * offsets.length)] ?? 180;
  return {
    primary: hslToHex(hue, 0.6 + random() * 0.25, 0.4 + random() * 0.1),
    secondary: hslToHex((hue + offset) % 360, 0.55 + random() * 0.25, 0.4 + random() * 0.1),
  };
}

/** Lit les couleurs mémorisées ; tout ce qui n'est pas une couleur valide est ignoré. */
export function parseThemeColors(stored: string | null): ThemeColors {
  try {
    const value = JSON.parse(stored ?? '{}') as Record<string, unknown> | null;
    const primary = normalizeHex(value?.primary);
    const secondary = normalizeHex(value?.secondary);
    return { ...(primary ? { primary } : {}), ...(secondary ? { secondary } : {}) };
  } catch {
    return {};
  }
}
