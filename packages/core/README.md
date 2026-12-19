# @bncui/core

Le cœur de bnc-ui, sans affichage : il ne contient ni balise HTML, ni CSS, ni composant React Native.
Il est utilisé par [`@bncui/ui`](../ui/README.md) (web, Ant Design) et [`@bncui/native`](../native/README.md)
(mobile, React Native Paper), qui le réexportent tous les deux.

On l'importe directement dans les fichiers lus par le web **et** le mobile : resources, traductions,
configuration commune.

```ts
// src/resources/products.ts
import { defineResource } from '@bncui/core';

export const products = defineResource<Product>({
  name: 'products',
  icon: 'shopping', // nom neutre : Ant Design sur le web, Material Design Icons sur mobile
  fields: {
    name: { type: 'text', required: true, searchable: true },
    price: { type: 'money', sortable: true },
  },
  access: { delete: ['admin'] },
});
```

```ts
// src/shared.ts
import { defineCoreConfig } from '@bncui/core';
import { products } from './resources/products';

export const sharedConfig = defineCoreConfig({
  app: { name: 'Mon app' },
  resources: [products],
  i18n: { defaultLocale: 'fr', fallbackLocale: 'en', locales: { fr: {}, en: {} } },
});
```

Le web passe `{ ...sharedConfig, theme, router, dataProvider }` à `defineConfig` de `@bncui/ui`, le mobile
`{ ...sharedConfig, storage, theme, dataProvider }` à `defineNativeConfig` de `@bncui/native`.
`bnc init --mobile` ([CLI](../cli/README.md)) crée ces fichiers.

## Contenu

- resources : `defineResource`, types de champs, relations, actions, règles d'accès par rôle ;
- données : `DataProvider`, `useList`, `useOne`, `useCreate`… (TanStack Query) ; providers REST,
  mémoire et Refine (`@bncui/core/providers/rest`, `/memory`, `/refine`) ;
- authentification et permissions : `AuthProvider`, `useAuth`, `useCan`, visibilité des champs ;
- i18n (i18next) : messages fr et en, formats de nombres, montants et dates ;
- validation : `validateField`, règles des champs et Standard Schema ;
- logique des écrans, pour une autre interface : `useResourceList`, `useResourceForm`,
  `useRecordActions`.

## Dépendances

`react`, `@tanstack/react-query`, `i18next`, `react-i18next` et `dayjs`, en dépendances pairs.

## Licence

MIT
