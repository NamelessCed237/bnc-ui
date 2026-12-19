import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { AuthProvider, Identity, LoginResult } from './types';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface AuthContextValue {
  /** false si le projet n'a pas fourni d'authProvider : tout est accessible, sans connexion. */
  enabled: boolean;
  status: AuthStatus;
  identity: Identity | null;
  roles: string[];
  login: (params: Record<string, unknown>) => Promise<LoginResult>;
  logout: () => Promise<void>;
  /** Recharge l'identité et les rôles (ex. après mise à jour du profil). */
  refresh: () => Promise<void>;
  provider: AuthProvider | undefined;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface Session {
  status: AuthStatus;
  identity: Identity | null;
  roles: string[];
}

const ANONYMOUS: Session = { status: 'authenticated', identity: null, roles: [] };
const SIGNED_OUT: Session = { status: 'unauthenticated', identity: null, roles: [] };

async function loadSession(provider: AuthProvider): Promise<Session> {
  const { authenticated } = await provider.check();
  if (!authenticated) return SIGNED_OUT;
  const [identity, roles] = await Promise.all([
    provider.getIdentity(),
    provider.getRoles?.() ?? Promise.resolve([]),
  ]);
  return { status: 'authenticated', identity, roles };
}

export function AuthContextProvider({
  provider,
  children,
}: {
  provider: AuthProvider | undefined;
  children: ReactNode;
}) {
  const [session, setSession] = useState<Session>(() =>
    provider ? { status: 'loading', identity: null, roles: [] } : ANONYMOUS,
  );

  const refresh = useCallback(async () => {
    if (!provider) return;
    try {
      setSession(await loadSession(provider));
    } catch {
      setSession(SIGNED_OUT);
    }
  }, [provider]);

  // Restaure la session au démarrage (cookie, token stocké…).
  useEffect(() => {
    if (!provider) return;
    let cancelled = false;
    void loadSession(provider)
      .catch(() => SIGNED_OUT)
      .then((restored) => {
        if (!cancelled) setSession(restored);
      });
    return () => {
      cancelled = true;
    };
  }, [provider]);

  const login = useCallback(
    async (params: Record<string, unknown>): Promise<LoginResult> => {
      if (!provider) return { success: true };
      const result = await provider.login(params);
      if (result.success) await refresh();
      return result;
    },
    [provider, refresh],
  );

  const logout = useCallback(async () => {
    if (!provider) return;
    await provider.logout();
    setSession(SIGNED_OUT);
  }, [provider]);

  const value = useMemo<AuthContextValue>(
    () => ({ enabled: !!provider, ...session, login, logout, refresh, provider }),
    [provider, session, login, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth doit être utilisé dans <BncApp>.');
  return context;
}

/** Auth, ou null hors de l'application (composants utilisés seuls). */
export function useOptionalAuth(): AuthContextValue | null {
  return useContext(AuthContext);
}
