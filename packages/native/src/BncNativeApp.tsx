import { BncConfigProvider, BncCoreProviders, I18nProvider } from '@bncui/core';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Portal } from 'react-native-paper';
import type { BncNativeConfig } from './config';
import { FeedbackProvider } from './feedback';
import { nativeI18nPlatform } from './i18n';
import { Splash } from './Splash';
import { nativeStorage } from './storage';
import { NativeThemeProvider } from './ThemeProvider';

export interface BncNativeAppProps {
  config: BncNativeConfig;
  /** Affiché pendant le chargement (stockage, langue). Défaut : un indicateur centré. */
  loading?: ReactNode;
  /** En général <Slot /> d'Expo Router. */
  children: ReactNode;
}

/**
 * Racine de l'app mobile : stockage, configuration, i18n, thème Paper, puis les providers
 * communs au web (auth, resources, données, permissions). À placer dans `app/_layout.tsx`.
 */
export function BncNativeApp({ config, loading, children }: BncNativeAppProps) {
  const storage = useMemo(() => config.storage ?? nativeStorage(), [config.storage]);
  const pending = (storage as { ready?: Promise<void> }).ready;
  const [ready, setReady] = useState(pending === undefined);
  useEffect(() => {
    let alive = true;
    void pending?.then(() => {
      if (alive) setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [pending]);

  const fullConfig = useMemo(() => ({ ...config, storage }), [config, storage]);
  const platform = useMemo(() => nativeI18nPlatform(storage), [storage]);
  const fallback = loading ?? <Splash />;

  if (!ready) return fallback;
  return (
    <BncConfigProvider config={fullConfig}>
      <I18nProvider options={config.i18n} platform={platform} fallback={fallback}>
        <NativeThemeProvider options={config.theme} storage={storage}>
          <BncCoreProviders config={fullConfig}>
            {/* Les boîtes de dialogue (Portal de Paper) s'affichent ici, sous les providers de données. */}
            <Portal.Host>
              <FeedbackProvider>{children}</FeedbackProvider>
            </Portal.Host>
          </BncCoreProviders>
        </NativeThemeProvider>
      </I18nProvider>
    </BncConfigProvider>
  );
}
