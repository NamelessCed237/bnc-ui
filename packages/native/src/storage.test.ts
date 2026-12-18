import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getAllKeys: async () => [...store.keys()],
    multiGet: async (keys: string[]) => keys.map((key) => [key, store.get(key) ?? null]),
    setItem: async (key: string, value: string) => void store.set(key, value),
    removeItem: async (key: string) => void store.delete(key),
  },
}));

const { createNativeStorage } = await import('./storage');

beforeEach(() => store.clear());

describe('stockage natif', () => {
  it('charge les valeurs enregistrées, avec son préfixe seulement', async () => {
    store.set('bnc:bnc-locale', 'en');
    store.set('autre-app', 'x');
    const storage = createNativeStorage();
    await storage.ready;
    expect(storage.getItem('bnc-locale')).toBe('en');
    expect(storage.getItem('autre-app')).toBeNull();
  });

  it('répond tout de suite et écrit dans AsyncStorage en arrière-plan', async () => {
    const storage = createNativeStorage();
    await storage.ready;
    storage.setItem('bnc-theme-mode', 'dark');
    expect(storage.getItem('bnc-theme-mode')).toBe('dark');
    await Promise.resolve();
    expect(store.get('bnc:bnc-theme-mode')).toBe('dark');
    storage.removeItem?.('bnc-theme-mode');
    expect(storage.getItem('bnc-theme-mode')).toBeNull();
    await Promise.resolve();
    expect(store.has('bnc:bnc-theme-mode')).toBe(false);
  });

  it('garde une écriture faite pendant le chargement', async () => {
    store.set('bnc:bnc-locale', 'en');
    const storage = createNativeStorage();
    storage.setItem('bnc-locale', 'fr');
    await storage.ready;
    expect(storage.getItem('bnc-locale')).toBe('fr');
  });
});
