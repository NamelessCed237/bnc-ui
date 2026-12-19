/**
 * Stockage clé-valeur synchrone : langue choisie, thème, données du provider mémoire.
 * Web : localStorage (défaut). Mobile : un cache en mémoire chargé depuis AsyncStorage au démarrage
 * (fourni par @bncui/native).
 */
export interface KeyValueStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem?: (key: string) => void;
}

/** Stockage en mémoire : rien ne survit au redémarrage. */
export function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
    removeItem: (key) => {
      values.delete(key);
    },
  };
}

/** localStorage s'il existe et répond (navigateur), sinon un stockage en mémoire. */
export function defaultStorage(): KeyValueStorage {
  try {
    const storage = (globalThis as { localStorage?: Storage }).localStorage;
    if (storage) {
      storage.getItem('bnc-storage-test');
      return storage;
    }
  } catch {
    // localStorage bloqué (navigation privée stricte, iframe…)
  }
  return memoryStorage();
}

/** Lecture qui ne lève jamais : un stockage indisponible vaut une valeur absente. */
export function readStorage(storage: KeyValueStorage, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(storage: KeyValueStorage, key: string, value: string): void {
  try {
    storage.setItem(key, value);
  } catch {
    // stockage plein ou indisponible : le choix ne sera simplement pas mémorisé
  }
}
