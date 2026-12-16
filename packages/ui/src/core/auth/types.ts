export interface Identity {
  id: string | number;
  name: string;
  email?: string;
  avatar?: string;
  [key: string]: unknown;
}

export interface LoginResult {
  success: boolean;
  /** Où aller après connexion. Défaut : la page demandée avant la redirection, sinon l'accueil. */
  redirectTo?: string;
  /** Message affiché si la connexion échoue (texte ou clé i18n). */
  error?: string;
}

export interface CheckResult {
  authenticated: boolean;
}

/**
 * Fourni par le projet hôte : chaque backend authentifie différemment.
 * Seules `login`, `logout`, `check` et `getIdentity` sont obligatoires.
 */
export interface AuthProvider {
  login: (params: Record<string, unknown>) => Promise<LoginResult>;
  logout: () => Promise<void>;
  check: () => Promise<CheckResult>;
  getIdentity: () => Promise<Identity | null>;
  /** Rôles de l'utilisateur, utilisés par les règles `access` des resources. */
  getRoles?: () => Promise<string[]>;
  /** Décision d'accès personnalisée. Remplace les règles `access` des resources. */
  can?: (params: { resource: string; action: string }) => Promise<boolean>;
  /** Appelé sur une erreur d'API (phase 3) : `logout: true` déconnecte l'utilisateur. */
  onError?: (error: unknown) => Promise<{ logout?: boolean }>;
  /** Mise à jour du profil depuis la page Profil. */
  updateProfile?: (values: Partial<Identity>) => Promise<void>;
}
