import { defineNativeConfig, nativeStorage } from '@bnc/native';
import { memoryDataProvider } from '@bnc/native/providers/memory';
import { createDemoAuthProvider, seed, sharedConfig } from 'demo-shared';

// Resources, langues et formats : les mêmes fichiers que le playground web (demo-shared).
// Ici, seulement ce qui est propre au mobile : thème Paper, stockage de l'app, données.
const storage = nativeStorage();

export const config = defineNativeConfig({
  ...sharedConfig,
  storage,
  theme: { primaryColor: '#4f46e5' },
  authProvider: createDemoAuthProvider(storage),
  // Démo hors ligne : données en mémoire, remises à zéro au lancement.
  // Une vraie app passe ici restDataProvider({ apiUrl }) comme le web.
  dataProvider: memoryDataProvider(seed),
});
