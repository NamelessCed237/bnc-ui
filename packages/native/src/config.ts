import type { BncCoreConfig } from '@bncui/core';
import type { NativeThemeOptions } from './theme';

/** Configuration de l'app mobile : la configuration partagée avec le web, plus le thème mobile. */
export interface BncNativeConfig extends BncCoreConfig {
  theme?: NativeThemeOptions;
}

/** Aide au typage de la configuration mobile. */
export function defineNativeConfig<const T extends BncNativeConfig>(config: T): T {
  return config;
}
