import {
  defaultStorage,
  type AuthProvider,
  type Identity,
  type KeyValueStorage,
} from '@bncui/core';

// Faux backend d'authentification de la démo : comptes de démo, session dans le stockage de l'appareil
// (localStorage sur le web, AsyncStorage sur mobile).
// Dans un vrai projet, ces fonctions appellent votre API (JWT, cookies, OAuth…).

export const DEMO_PASSWORD = 'demo';

interface DemoUser extends Identity {
  roles: string[];
}

const USERS: DemoUser[] = [
  { id: 1, name: 'Alice Admin', email: 'admin@demo.test', roles: ['admin'] },
  { id: 2, name: 'Eddy Editor', email: 'editor@demo.test', roles: ['editor'] },
  { id: 3, name: 'Vera Viewer', email: 'viewer@demo.test', roles: ['viewer'] },
];

export const DEMO_ACCOUNTS = USERS.map(({ email, roles }) => ({ email, role: roles[0]! }));

const SESSION_KEY = 'playground-session';
const PROFILE_KEY = 'playground-profiles';

const wait = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

/** Provider d'auth de démo, sur le stockage donné. */
export function createDemoAuthProvider(storage: KeyValueStorage = defaultStorage()): AuthProvider {
  function storedProfiles(): Record<string, Partial<Identity>> {
    return JSON.parse(storage.getItem(PROFILE_KEY) ?? '{}') as Record<string, Partial<Identity>>;
  }

  function currentUser(): DemoUser | null {
    const id = storage.getItem(SESSION_KEY);
    const user = USERS.find((candidate) => String(candidate.id) === id);
    return user ? { ...user, ...storedProfiles()[String(user.id)] } : null;
  }

  return {
    async login({ email, password }) {
      await wait();
      const user = USERS.find((candidate) => candidate.email === email);
      if (!user || password !== DEMO_PASSWORD) return { success: false };
      storage.setItem(SESSION_KEY, String(user.id));
      return { success: true };
    },
    async logout() {
      await wait(100);
      storage.removeItem?.(SESSION_KEY);
    },
    async check() {
      return { authenticated: currentUser() !== null };
    },
    async getIdentity() {
      const user = currentUser();
      if (!user) return null;
      const { roles: _roles, ...identity } = user;
      return identity;
    },
    async getRoles() {
      return currentUser()?.roles ?? [];
    },
    async updateProfile(values) {
      await wait();
      const user = currentUser();
      if (!user) throw new Error('Non connecté');
      const profiles = storedProfiles();
      profiles[String(user.id)] = { ...profiles[String(user.id)], ...values };
      storage.setItem(PROFILE_KEY, JSON.stringify(profiles));
    },
  };
}
