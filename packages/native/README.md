# @bnc/native

Rendu mobile de bnc-ui : React Native, Expo Router et React Native Paper (Material Design 3).
Les resources, langues, permissions et data providers sont ceux du web (`@bnc/core`) : un même
fichier de resource sert les deux applications.

## Installation (app Expo)

```bash
npx expo install @bnc/native react-native-paper @expo/vector-icons expo-router expo-localization \
  @react-native-async-storage/async-storage react-native-safe-area-context react-native-screens \
  react-native-gesture-handler react-native-reanimated
npm install @tanstack/react-query i18next react-i18next dayjs
```

## Utilisation

```ts
// src/config.ts
import { defineNativeConfig, nativeStorage } from '@bnc/native';
import { restDataProvider } from '@bnc/native/providers/rest';
import { sharedConfig } from './shared'; // resources et langues communes avec le web

export const config = defineNativeConfig({
  ...sharedConfig,
  storage: nativeStorage(),
  theme: { primaryColor: '#4f46e5' },
  dataProvider: restDataProvider({ apiUrl: 'https://api.example.com' }),
});
```

Fichiers Expo Router :

| Fichier                          | Contenu                                                           |
| -------------------------------- | ----------------------------------------------------------------- |
| `app/_layout.tsx`                | `<BncNativeApp config={config}><Slot /></BncNativeApp>`           |
| `app/login.tsx`                  | `export { LoginScreen as default } from '@bnc/native'`            |
| `app/(app)/_layout.tsx`          | `export { BncDrawerLayout as default } from '@bnc/native/drawer'` |
| `app/(app)/index.tsx`            | `HomeScreen`                                                      |
| `app/(app)/settings.tsx`         | `SettingsScreen`                                                  |
| `app/(app)/[resource]/index.tsx` | `ResourceListScreen`                                              |

Le tiroir liste les resources permises à l'utilisateur, groupées comme sur le web.
Les icônes sont des noms [Material Community Icons](https://pictogrammers.com/library/mdi/)
(`icon: 'shopping'`), affichés aussi sur le web.

## Plateformes

- **Stockage** : `nativeStorage()` charge AsyncStorage au démarrage et répond ensuite de façon
  synchrone (langue, thème, colonnes, session). `<BncNativeApp>` attend ce chargement.
- **Langue** : celle de l'appareil (`expo-localization`) au premier lancement.
- **Arabe et autres langues RTL** : sur iOS et Android, le sens de lecture change au prochain
  lancement (limite de React Native) ; l'écran Paramètres le signale.
