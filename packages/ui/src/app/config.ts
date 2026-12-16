import type { I18nOptions } from '../i18n/types';
import type { ThemeOptions } from '../theme/buildTheme';

export interface AppOptions {
  /** Nom de l'application (titre, header, page de connexion). */
  name: string;
  /** URL du logo. */
  logo?: string;
}

/** Configuration du projet hôte. Elle s'enrichira des resources, providers et routes en phase 2. */
export interface BncConfig {
  app: AppOptions;
  theme?: ThemeOptions;
  i18n?: I18nOptions;
}

/** Aide au typage de `bnc.config.ts`. */
export function defineConfig<const T extends BncConfig>(config: T): T {
  return config;
}
