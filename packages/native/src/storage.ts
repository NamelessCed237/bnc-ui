import AsyncStorage from '@react-native-async-storage/async-storage';
import type { KeyValueStorage } from '@bncui/core';

/** Stockage synchrone pour le core, chargé depuis AsyncStorage au démarrage. */
export interface NativeStorage extends KeyValueStorage {
  /** Résolu quand les valeurs enregistrées sont chargées. <BncNativeApp> l'attend avant d'afficher l'app. */
  ready: Promise<void>;
}

/**
 * AsyncStorage est asynchrone, le core lit ses préférences de façon synchrone (langue, thème,
 * colonnes, session de démo). Ce stockage garde donc une copie en mémoire : il la remplit au
 * démarrage, répond tout de suite aux lectures et écrit dans AsyncStorage en arrière-plan.
 *
 * @param prefix Préfixe des clés dans AsyncStorage.
 */
export function createNativeStorage(prefix = 'bnc:'): NativeStorage {
  const cache = new Map<string, string>();
  const removed = new Set<string>();
  const ready = (async () => {
    try {
      const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(prefix));
      const pairs = await AsyncStorage.multiGet(keys);
      for (const [fullKey, value] of pairs) {
        const key = fullKey.slice(prefix.length);
        // Une écriture faite pendant le chargement est plus récente : elle est gardée.
        if (value !== null && !cache.has(key) && !removed.has(key)) cache.set(key, value);
      }
    } catch {
      // stockage indisponible : l'app démarre avec les valeurs par défaut
    }
  })();
  return {
    ready,
    getItem: (key) => cache.get(key) ?? null,
    setItem: (key, value) => {
      cache.set(key, value);
      removed.delete(key);
      void AsyncStorage.setItem(prefix + key, value).catch(() => undefined);
    },
    removeItem: (key) => {
      cache.delete(key);
      removed.add(key);
      void AsyncStorage.removeItem(prefix + key).catch(() => undefined);
    },
  };
}

let shared: NativeStorage | undefined;

/** Stockage de l'app, créé au premier appel. À passer aux providers qui en ont besoin (auth, données). */
export function nativeStorage(): NativeStorage {
  shared ??= createNativeStorage();
  return shared;
}
