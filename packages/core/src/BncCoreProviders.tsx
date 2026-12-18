import { useCallback, useMemo, type ReactNode } from 'react';
import { AccessProvider } from './access/AccessContext';
import { AuthContextProvider, useAuth } from './auth/AuthContext';
import type { BncCoreConfig } from './config';
import { DataRoot } from './data/DataContext';
import { RegistryProvider } from './resources/RegistryContext';
import { createResourceRegistry } from './resources/registry';

/** Données : providers de la config ; une erreur passe par `authProvider.onError` (ex. 401 → déconnexion). */
function CoreData({ config, children }: { config: BncCoreConfig; children: ReactNode }) {
  const { provider, logout } = useAuth();
  const onError = useCallback(
    (error: unknown) => {
      void provider?.onError?.(error).then((result) => {
        if (result.logout) void logout();
      });
    },
    [provider, logout],
  );
  return (
    <DataRoot
      dataProvider={config.dataProvider}
      dataProviders={config.dataProviders}
      queryClient={config.queryClient}
      onError={onError}
    >
      {children}
    </DataRoot>
  );
}

/**
 * Providers communs au web et au mobile : authentification, registre des resources,
 * données (TanStack Query) et permissions. Chaque plateforme les place sous son thème et son i18n.
 */
export function BncCoreProviders({
  config,
  children,
}: {
  config: BncCoreConfig;
  children: ReactNode;
}) {
  const registry = useMemo(() => createResourceRegistry(config.resources), [config.resources]);
  return (
    <AuthContextProvider provider={config.authProvider}>
      <RegistryProvider registry={registry}>
        <CoreData config={config}>
          <AccessProvider registry={registry}>{children}</AccessProvider>
        </CoreData>
      </RegistryProvider>
    </AuthContextProvider>
  );
}
