import { DesktopOutlined, MoonOutlined, SunOutlined } from '@ant-design/icons';
import { Segmented, Tooltip } from 'antd';
import type { ReactNode } from 'react';
import { useT } from '../i18n/I18nProvider';
import type { ThemeMode } from '../theme/script';
import { useThemeMode } from '../theme/ThemeProvider';

const ICONS: Record<ThemeMode, ReactNode> = {
  light: <SunOutlined />,
  dark: <MoonOutlined />,
  system: <DesktopOutlined />,
};

export interface ThemeSwitcherProps {
  /** 'icons' : icônes seules avec infobulle. 'labels' : icône et libellé. */
  variant?: 'icons' | 'labels';
  size?: 'small' | 'middle' | 'large';
}

export function ThemeSwitcher({ variant = 'icons', size }: ThemeSwitcherProps) {
  const { mode, setMode } = useThemeMode();
  const t = useT();
  const modes: ThemeMode[] = ['light', 'dark', 'system'];

  return (
    <Segmented<ThemeMode>
      aria-label={t('theme.label')}
      size={size}
      value={mode}
      onChange={setMode}
      options={modes.map((value) => ({
        value,
        label:
          variant === 'labels' ? (
            <span>
              {ICONS[value]} {t(`theme.${value}`)}
            </span>
          ) : (
            <Tooltip title={t(`theme.${value}`)}>
              <span aria-label={t(`theme.${value}`)}>{ICONS[value]}</span>
            </Tooltip>
          ),
      }))}
    />
  );
}
