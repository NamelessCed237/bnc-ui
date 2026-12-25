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
import { BgColorsOutlined, CheckOutlined, UndoOutlined } from '@ant-design/icons';
import { Button, ColorPicker, Flex, Segmented, Tooltip, Typography, theme } from 'antd';
import { useState } from 'react';
import { useThemeMode } from '../theme/ThemeProvider';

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
  const { token } = theme.useToken();
  return (
    <Tooltip title={label}>
      <button
        type="button"
        aria-label={label}
        aria-pressed={selected}
        onClick={() => onSelect(color)}
        style={{
          width: 32,
          height: 32,
          padding: 0,
          cursor: 'pointer',
          borderRadius: token.borderRadius,
          border: `1px solid ${token.colorBorder}`,
          background: color,
          color: readableOn(color),
        }}
      >
        {selected ? <CheckOutlined /> : null}
      </button>
    </Tooltip>
  );
}

/**
 * Couleurs de l'interface au choix de l'utilisateur : thèmes prêts à l'emploi, palette et couleur
 * libre pour la principale et la secondaire. Appliqué tout de suite et mémorisé.
 * N'affiche rien avec `userColors: false`.
 */
export function ThemeCustomizer() {
  const { colors, setColors, defaultColors, colorThemes, userColors } = useThemeMode();
  const { token } = theme.useToken();
  const t = useT();
  const resolveText = useResolveText();
  const [role, setRole] = useState<ThemeColorRole>('primary');

  const current = colors[role] ?? defaultColors[role];
  const hue = paletteHueOf(current);
  const select = (color: string) => setColors({ ...colors, [role]: color });

  if (!userColors) return null;

  return (
    <Flex vertical gap={24}>
      <div>
        <Typography.Paragraph>{t('theme.readyMade')}</Typography.Paragraph>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
            gap: 8,
          }}
        >
          {colorThemes.map(({ label, primary, secondary }) => {
            const selected = colors.primary === primary && colors.secondary === secondary;
            return (
              <Button
                key={label}
                aria-pressed={selected}
                onClick={() => setColors({ primary, secondary })}
                style={{
                  justifyContent: 'flex-start',
                  ...(selected ? { borderColor: token.colorPrimary } : {}),
                }}
                icon={
                  <span aria-hidden style={{ display: 'inline-flex' }}>
                    {[primary, secondary].map((color, index) => (
                      <span
                        key={index}
                        style={{ width: 12, height: 16, background: color, display: 'block' }}
                      />
                    ))}
                  </span>
                }
              >
                {resolveText(label)}
              </Button>
            );
          })}
        </div>
      </div>

      <div>
        <Typography.Paragraph>{t('theme.myTheme')}</Typography.Paragraph>
        <Flex vertical gap={16} align="flex-start">
          <div>
            <Segmented<ThemeColorRole>
              aria-label={t('theme.myTheme')}
              value={role}
              onChange={setRole}
              options={(['primary', 'secondary'] as const).map((value) => ({
                value,
                label: (
                  <Flex align="center" gap={8}>
                    <span
                      aria-hidden
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        background: colors[value] ?? defaultColors[value],
                      }}
                    />
                    {t(`theme.${value}`)}
                  </Flex>
                ),
              }))}
            />
            <br />
            <Typography.Text type="secondary">{t(`theme.${role}Help`)}</Typography.Text>
          </div>
          <Flex wrap gap={8} role="group" aria-label={t(`theme.${role}`)}>
            {COLOR_PALETTE.map(({ name, color }) => (
              <Swatch
                key={name}
                color={color}
                label={t(`theme.hues.${name}`)}
                selected={hue?.name === name}
                onSelect={select}
              />
            ))}
          </Flex>
          <div>
            <Typography.Paragraph type="secondary">{t('theme.shades')}</Typography.Paragraph>
            <Flex wrap gap={8} role="group" aria-label={t('theme.shades')}>
              {[...new Set(colorShades(hue?.color ?? current))].map((color) => (
                <Swatch
                  key={color}
                  color={color}
                  label={color}
                  selected={color === current}
                  onSelect={select}
                />
              ))}
            </Flex>
          </div>
          <Flex align="center" gap={12} wrap>
            <Typography.Text>{t('theme.customColor')}</Typography.Text>
            <ColorPicker
              value={current}
              format="hex"
              disabledAlpha
              disabledFormat
              showText
              onChangeComplete={(color) => {
                const hex = normalizeHex(color.toHexString());
                if (hex) select(hex);
              }}
            />
          </Flex>
          <Typography.Text type="secondary">{t('theme.contrastNote')}</Typography.Text>
        </Flex>
      </div>

      <Flex wrap gap={8}>
        <Button
          type="primary"
          icon={<BgColorsOutlined />}
          onClick={() => setColors(generateThemeColors())}
        >
          {t('theme.generate')}
        </Button>
        <Button
          icon={<UndoOutlined />}
          disabled={!colors.primary && !colors.secondary}
          onClick={() => setColors({})}
        >
          {t('theme.resetColors')}
        </Button>
      </Flex>
    </Flex>
  );
}
