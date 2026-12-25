import type { QueryClient } from '@tanstack/react-query';
import { createContext, useContext, type ReactNode } from 'react';
import type { AuthProvider } from './auth/types';
import type { DataProvider } from './data/types';
import type { I18nOptions } from './i18n/types';
import type { PaymentProvider } from './payments/types';
import type { AnyResource } from './resources/registry';
import type { KeyValueStorage } from './storage';

export interface AppOptions {
  /** Nom de l'application (titre, header, page de connexion). */
  name: string;
  /** URL du logo. */
  logo?: string;
}

export interface FormatOptions {
  /** Devise par défaut des champs `money` (code ISO 4217). Défaut : 'EUR'. */
  currency?: string;
}

/**
 * Partie de la configuration commune au web et au mobile : un projet peut l'écrire une fois
 * et l'étendre avec la configuration d'affichage de chaque plateforme.
 */
export interface BncCoreConfig {
  app: AppOptions;
  i18n?: I18nOptions;
  /** Authentification. Sans authProvider, l'app est accessible sans connexion. */
  authProvider?: AuthProvider;
  /** Accès aux données des resources. */
  dataProvider?: DataProvider;
  /** Providers supplémentaires, choisis par `resource.dataProvider`. */
  dataProviders?: Record<string, DataProvider>;
  /** Paiements, pour <PaymentButton>. */
  paymentProvider?: PaymentProvider;
  /** Client TanStack Query, si le projet en a déjà un. */
  queryClient?: QueryClient;
  resources?: AnyResource[];
  formats?: FormatOptions;
  /** Stockage des préférences (langue, thème). Défaut : localStorage sur le web. */
  storage?: KeyValueStorage;
}

/** Aide au typage de la configuration partagée (ex. `shared/app.ts`). */
export function defineCoreConfig<const T extends BncCoreConfig>(config: T): T {
  return config;
}

const ConfigContext = createContext<BncCoreConfig | null>(null);

/** Rend la configuration disponible aux hooks du core. Posé par <BncProvider> (web) ou <BncNativeApp>. */
export function BncConfigProvider<T extends BncCoreConfig>({
  config,
  children,
}: {
  config: T;
  children: ReactNode;
}) {
  return <ConfigContext.Provider value={config}>{children}</ConfigContext.Provider>;
}

/** Configuration, ou null hors de l'application. Une plateforme peut préciser son type : `useOptionalBncConfig<BncConfig>()`. */
export function useOptionalBncConfig<T extends BncCoreConfig = BncCoreConfig>(): T | null {
  return useContext(ConfigContext) as T | null;
}

export function useBncCoreConfig<T extends BncCoreConfig = BncCoreConfig>(): T {
  const config = useOptionalBncConfig<T>();
  if (!config)
    throw new Error("[bnc] Configuration absente : placez ce composant dans l'application.");
  return config;
}
