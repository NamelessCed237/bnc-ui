# @bncui/native

Rendu mobile de bnc-ui : React Native, Expo Router et React Native Paper (Material Design 3).
Les resources, langues, permissions et data providers sont ceux du web (`@bncui/core`) : un même
fichier de resource sert les deux applications.

## Le plus rapide

```bash
npx @bncui/cli init mon-app --mobile
```

crée un projet avec le dashboard web et l'app Expo, branchés sur les mêmes resources (voir le [README de la CLI](../cli/README.md)). La suite explique comment l'ajouter à une app Expo existante.

## Installation (app Expo existante)

```bash
npx expo install @bncui/native react-native-paper @expo/vector-icons expo-router expo-localization \
  @react-native-async-storage/async-storage react-native-safe-area-context react-native-screens \
  react-native-gesture-handler react-native-reanimated
npm install @tanstack/react-query i18next react-i18next dayjs
```

## Utilisation

```ts
// src/config.ts
import { defineNativeConfig, nativeStorage } from '@bncui/native';
import { restDataProvider } from '@bncui/native/providers/rest';
import { sharedConfig } from './shared'; // resources et langues communes avec le web

export const config = defineNativeConfig({
  ...sharedConfig,
  storage: nativeStorage(),
  theme: { primaryColor: '#4f46e5' },
  dataProvider: restDataProvider({ apiUrl: 'https://api.example.com' }),
});
```

Fichiers Expo Router :

| Fichier                               | Contenu                                                             |
| ------------------------------------- | ------------------------------------------------------------------- |
| `app/_layout.tsx`                     | `<BncNativeApp config={config}><Slot /></BncNativeApp>`             |
| `app/login.tsx`                       | `export { LoginScreen as default } from '@bncui/native'`            |
| `app/(app)/_layout.tsx`               | `export { BncDrawerLayout as default } from '@bncui/native/drawer'` |
| `app/(app)/index.tsx`                 | `HomeScreen`                                                        |
| `app/(app)/settings.tsx`              | `SettingsScreen`                                                    |
| `app/(app)/[resource]/index.tsx`      | `ResourceListScreen`                                                |
| `app/(app)/[resource]/create.tsx`     | `<ResourceFormScreen action="create" />`                            |
| `app/(app)/[resource]/[id]/index.tsx` | `ResourceShowScreen`                                                |
| `app/(app)/[resource]/[id]/edit.tsx`  | `<ResourceFormScreen action="edit" />`                              |

Le tiroir liste les resources permises à l'utilisateur, groupées comme sur le web.
Les icônes sont des noms [Material Community Icons](https://pictogrammers.com/library/mdi/)
(`icon: 'shopping'`), affichés aussi sur le web.

## Écrans CRUD générés

Les écrans sont construits depuis le même fichier de resource que le web :

- **Liste** : recherche (champs `searchable`), filtres (`filterable` : choix, intervalle, dates,
  relation, texte), tri (`sortable`), chargement par pages, actualisation en tirant, appui long
  pour les actions (`actions.row`, avec confirmation), bouton de création.
- **Fiche** : champs permis, actions, relations `hasMany` (premiers éléments, « Voir », « Ajouter »).
- **Formulaire** : étapes (`steps`), champs conditionnels (`visibleWhen`), validation des
  `rules` et du `schema`, erreurs du serveur sous les champs.
- **Rôles** : un champ non visible (`access.view`) disparaît partout ; un champ non modifiable
  (`access.edit`) est grisé et jamais envoyé. Les actions et pages suivent `access`.
- **Liens entre écrans** : un paramètre de route qui porte le nom d'un champ filtre la liste
  (`/products?categoryId=3`) ou préremplit la création (`/products/create?categoryId=3`).

`render` et `input` d'un champ rendent des éléments web : le mobile les ignore. Pour un rendu
sur mesure sur mobile, déclarez `native: { render, input }` dans le champ.

Limites actuelles : les dates se saisissent au clavier (`AAAA-MM-JJ`, `AAAA-MM-JJ HH:mm`),
les images et fichiers par leur adresse (pas encore de sélecteur de fichiers).

## Balises pour vos propres écrans

Les balises du web existent aussi sur mobile, avec les mêmes noms et les mêmes props principales :
seul l'import change (`@bncui/native` au lieu de `@bncui/ui`).

```tsx
// app/(app)/stock.tsx
import { ResourceSelect, ResourceStat, ResourceTable, type Id } from '@bncui/native';
import { useState } from 'react';
import { ScrollView } from 'react-native';

export default function StockScreen() {
  const [category, setCategory] = useState<Id>();
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
      <ResourceStat resource="products" icon="shopping" />
      <ResourceSelect
        resource="categories"
        value={category}
        onChange={(value) => setCategory(value as Id | undefined)}
      />
      <ResourceTable
        resource="products"
        columns={['price', 'stock']}
        permanentFilters={
          category === undefined ? [] : [{ field: 'categoryId', operator: 'eq', value: category }]
        }
      />
    </ScrollView>
  );
}
```

| Balise            | Rôle                                                                    | Différences avec le web                                                                                                                                                                                                            |
| ----------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ResourceTable`   | lignes avec recherche, filtres, tri, actions (appui long) et pagination | `columns` choisit les 4 détails sous le titre ; `scrollable` pour une liste plein écran. Absents : `filterBar`, `layout`, `size`, `exportFormats`, `bulkActions`, `toolbarActions`, `syncWithUrl`, `columnSettings`, `definitions` |
| `ResourceForm`    | création ou édition, avec validation et étapes                          | `initialValues` en plus                                                                                                                                                                                                            |
| `ResourceSelect`  | choix d'enregistrements dans une boîte de dialogue, recherche serveur   | `label`, `error` et `help` en plus ; les props d'Ant Design n'existent pas                                                                                                                                                         |
| `ResourceDetails` | valeurs d'un enregistrement (`id` ou `record`)                          | `columns` s'applique à partir de 768 px de large                                                                                                                                                                                   |
| `ResourceValue`   | une valeur, selon le type du champ                                      |                                                                                                                                                                                                                                    |
| `ResourceStat`    | nombre d'enregistrements, avec `filters`                                | `icon` : nom d'icône                                                                                                                                                                                                               |
| `StatCard`        | indicateur : titre, valeur, évolution                                   | `icon` : nom d'icône                                                                                                                                                                                                               |

`PaymentButton` encaisse avec CoinnectivePay, comme sur le web. Sur mobile, donnez une URL complète :
`paymentProvider: restPaymentProvider({ url: 'https://exemple.com/api/payments', headers })`.

Comme sur le web, `ResourceForm` garde les valeurs saisies après une création : changez sa `key`
dans `onSaved` pour repartir d'un formulaire vide.

Le tiroir ne liste que les resources. Pour ouvrir vos écrans, ajoutez un lien dans l'accueil
(`<HomeScreen>…</HomeScreen>`) et leur titre dans le layout :

```tsx
<BncDrawerLayout>
  <Drawer.Screen name="stock" options={{ title: 'Stock' }} />
</BncDrawerLayout>
```

## Plateformes

- **Stockage** : `nativeStorage()` charge AsyncStorage au démarrage et répond ensuite de façon
  synchrone (langue, thème, colonnes, session). `<BncNativeApp>` attend ce chargement.
- **Couleurs** : l'écran Paramètres permet à l'utilisateur de choisir un thème ou ses propres
  couleurs principale et secondaire. Mêmes options que sur le web (`theme.userColors: false` pour
  retirer la section, `theme.colorThemes` pour vos thèmes) et même balise `<ThemeCustomizer />`.
- **Langue** : celle de l'appareil (`expo-localization`) au premier lancement.
- **Arabe et autres langues RTL** : sur iOS et Android, le sens de lecture change au prochain
  lancement (limite de React Native) ; l'écran Paramètres le signale.
