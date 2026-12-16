import { App as AntdApp, ConfigProvider, theme } from 'antd';
import { createContext, useContext, useLayoutEffect, type ReactNode } from 'react';
import { I18nProvider, useLocale } from '../i18n/I18nProvider';
import { ThemeProvider, useThemeMode } from '../theme/ThemeProvider';
import type { BncConfig } from './config';

const ConfigContext = createContext<BncConfig | null>(null);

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
    <ConfigProvider locale={antdLocale} direction={direction} theme={themeConfig}>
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

/** Branche thème, i18n et ConfigProvider d'antd. À placer à la racine de l'application. */
export function BncProvider({ config, fallback, children }: BncProviderProps) {
  return (
    <ConfigContext.Provider value={config}>
      <I18nProvider options={config.i18n} fallback={fallback}>
        <ThemeProvider options={config.theme}>
          <AntdBridge>{children}</AntdBridge>
        </ThemeProvider>
      </I18nProvider>
    </ConfigContext.Provider>
  );
}

/** Config, ou null hors de <BncProvider>. */
export function useOptionalBncConfig(): BncConfig | null {
  return useContext(ConfigContext);
}

export function useBncConfig(): BncConfig {
  const config = useContext(ConfigContext);
  if (!config) throw new Error('useBncConfig doit être utilisé dans <BncProvider>.');
  return config;
}
