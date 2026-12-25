import {
  COLOR_PALETTE,
  colorShades,
  generateThemeColors,
  normalizeHex,
  paletteHueOf,
  readableOn,
  useResolveText,
  useT,
  type ThemeColorRole,
} from '@bncui/core';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  Button,
  HelperText,
  Icon,
  SegmentedButtons,
  Text,
  TextInput,
  TouchableRipple,
  useTheme,
} from 'react-native-paper';
import { useThemeMode } from '../ThemeProvider';

function Swatch({
  color,
  label,
  selected,
  onSelect,
}: {
  color: string;
  label: string;
  selected: boolean;
  onSelect: (color: string) => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={() => onSelect(color)}
      style={[styles.swatch, { backgroundColor: color, borderColor: theme.colors.outline }]}
    >
      {selected ? <Icon source="check" size={20} color={readableOn(color)} /> : null}
    </Pressable>
  );
}

/** Code couleur au clavier : appliqué dès qu'il est complet. */
function ColorCodeInput({ color, onSelect }: { color: string; onSelect: (color: string) => void }) {
  const t = useT();
  // Saisie en cours, abandonnée dès que la couleur change autrement (palette, thème).
  const [draft, setDraft] = useState({ text: color, color });
  const text = draft.color === color ? draft.text : color;
  const invalid = normalizeHex(text) === null;
  return (
    <View>
      <TextInput
        mode="outlined"
        dense
        label={t('theme.colorCode')}
        accessibilityLabel={t('theme.colorCode')}
        value={text}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={7}
        error={invalid}
        onChangeText={(next) => {
          // '#abc' est valide mais peut être le début de '#abcdef' : attendre les six chiffres.
          const hex = /^#?[0-9a-f]{6}$/i.test(next.trim()) ? normalizeHex(next) : null;
          setDraft({ text: next, color: hex ?? color });
          if (hex) onSelect(hex);
        }}
        onBlur={() => {
          const hex = normalizeHex(text);
          if (hex && hex !== color) onSelect(hex);
        }}
      />
      {invalid ? <HelperText type="error">{t('theme.invalidColor')}</HelperText> : null}
    </View>
  );
}

/**
 * Couleurs de l'interface au choix de l'utilisateur : thèmes prêts à l'emploi, palette et code
 * couleur pour la principale et la secondaire. Appliqué tout de suite et mémorisé.
 * N'affiche rien avec `userColors: false`.
 */
export function ThemeCustomizer() {
  const { colors, setColors, defaultColors, colorThemes, userColors } = useThemeMode();
  const theme = useTheme();
  const t = useT();
  const resolveText = useResolveText();
  const [role, setRole] = useState<ThemeColorRole>('primary');

  const current = colors[role] ?? defaultColors[role];
  const hue = paletteHueOf(current);
  const select = (color: string) => setColors({ ...colors, [role]: color });

  if (!userColors) return null;

  return (
    <View style={styles.root}>
      <Text variant="titleSmall">{t('theme.readyMade')}</Text>
      <View style={styles.row}>
        {colorThemes.map(({ label, primary, secondary }) => {
          const selected = colors.primary === primary && colors.secondary === secondary;
          return (
            <TouchableRipple
              key={label}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setColors({ primary, secondary })}
              style={[
                styles.preset,
                {
                  borderColor: selected ? theme.colors.primary : theme.colors.outline,
                  backgroundColor: theme.colors.surface,
                },
              ]}
            >
              <View style={styles.presetContent}>
                <View style={[styles.dot, { backgroundColor: primary }]} />
                <View style={[styles.dot, { backgroundColor: secondary }]} />
                <Text variant="labelLarge" numberOfLines={1} style={styles.presetLabel}>
                  {resolveText(label)}
                </Text>
                {selected ? <Icon source="check" size={16} color={theme.colors.primary} /> : null}
              </View>
            </TouchableRipple>
          );
        })}
      </View>

      <Text variant="titleSmall">{t('theme.myTheme')}</Text>
      <SegmentedButtons
        value={role}
        onValueChange={(value) => setRole(value as ThemeColorRole)}
        buttons={[
          { value: 'primary', label: t('theme.primary') },
          { value: 'secondary', label: t('theme.secondary') },
        ]}
      />
      <Text variant="bodySmall">{t(`theme.${role}Help`)}</Text>
      <View style={styles.row}>
        {COLOR_PALETTE.map(({ name, color }) => (
          <Swatch
            key={name}
            color={color}
            label={t(`theme.hues.${name}`)}
            selected={hue?.name === name}
            onSelect={select}
          />
        ))}
      </View>
      <Text variant="bodySmall">{t('theme.shades')}</Text>
      <View style={styles.row}>
        {[...new Set(colorShades(hue?.color ?? current))].map((color) => (
          <Swatch
            key={color}
            color={color}
            label={color}
            selected={color === current}
            onSelect={select}
          />
        ))}
      </View>
      <ColorCodeInput key={role} color={current} onSelect={select} />
      <Text variant="bodySmall">{t('theme.contrastNote')}</Text>

      <View style={styles.row}>
        <Button mode="contained" icon="palette" onPress={() => setColors(generateThemeColors())}>
          {t('theme.generate')}
        </Button>
        <Button
          mode="outlined"
          icon="undo"
          disabled={!colors.primary && !colors.secondary}
          onPress={() => setColors({})}
        >
          {t('theme.resetColors')}
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  swatch: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  preset: { borderWidth: 1, borderRadius: 8, minWidth: 130, flexGrow: 1, flexBasis: '45%' },
  presetContent: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 10 },
  presetLabel: { flex: 1 },
  dot: { width: 16, height: 16, borderRadius: 8 },
});
