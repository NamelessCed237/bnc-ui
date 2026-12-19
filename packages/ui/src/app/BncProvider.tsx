import {
  BncConfigProvider,
  I18nProvider,
  useLocale,
  useOptionalBncConfig as useOptionalCoreConfig,
} from '@bncui/core';
import { App as AntdApp, ConfigProvider, theme } from 'antd';
import type { Locale } from 'antd/es/locale';
import { useLayoutEffect, useState, type ReactNode } from 'react';
import { webI18nPlatform } from '../i18n/web';
import { ThemeProvider, useThemeMode } from '../theme/ThemeProvider';
import type { BncConfig } from './config';

/** Aligne le fond et la couleur du <body> sur les tokens du thème courant. */
function BodyStyle() {
  const { token } = theme.useToken();
  useLayoutEffect(() => {
    const { style } = document.body;
    style.backgroundColor = token.colorBgLayout;
    style.color = token.colorText;
    style.fontFamily = token.fontFamily;
  }, [token.colorBgLayout, token.colorText, token.fontFamily]);
  return null;
}

function AntdBridge({ children }: { children: ReactNode }) {
  const { antdLocale, direction } = useLocale();
  const { themeConfig } = useThemeMode();
  return (
    <ConfigProvider
      locale={antdLocale as Locale | undefined}
      direction={direction}
      theme={themeConfig}
    >
      <AntdApp>
        <BodyStyle />
        {children}
      </AntdApp>
    </ConfigProvider>
  );
}

export interface BncProviderProps {
  config: BncConfig;
  /** Affiché pendant le chargement initial d'une langue ajoutée par le projet. */
  fallback?: ReactNode;
  children: ReactNode;
}

/** Branche configuration, thème, i18n et ConfigProvider d'antd. À placer à la racine de l'application. */
export function BncProvider({ config, fallback, children }: BncProviderProps) {
  const [platform] = useState(() => webI18nPlatform(config.storage));
  return (
    <BncConfigProvider config={config}>
      <I18nProvider options={config.i18n} platform={platform} fallback={fallback}>
        <ThemeProvider options={config.theme}>
          <AntdBridge>{children}</AntdBridge>
        </ThemeProvider>
      </I18nProvider>
    </BncConfigProvider>
  );
}

/** Config web, ou null hors de <BncProvider>. */
export function useOptionalBncConfig(): BncConfig | null {
  return useOptionalCoreConfig<BncConfig>();
}

export function useBncConfig(): BncConfig {
  const config = useOptionalBncConfig();
  if (!config) throw new Error('useBncConfig doit être utilisé dans <BncProvider>.');
  return config;
}
