# @bncui/ui

Kit de dashboard React basé sur Ant Design 6. Une resource se décrit en quelques lignes ; le package en tire le menu, les routes, le breadcrumb, le tableau (tri, recherche, filtres, export), les formulaires et la fiche détail. Thème clair, sombre ou système sans flash, français et anglais inclus, RTL, authentification et rôles.

## Démarrer

Le plus rapide est la CLI :

```bash
npx @bncui/cli init mon-dashboard
cd mon-dashboard
npm run dev
```

Voir [@bncui/cli](../cli/README.md). Pour l'installer à la main dans un projet Vite + React :

```bash
npm install @bncui/ui antd @ant-design/icons @tanstack/react-query dayjs i18next react-i18next react-router
```

```ts
// vite.config.ts
import { bnc } from '@bncui/ui/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { theme } from './src/theme.ts';

export default defineConfig({ plugins: [react(), bnc({ theme })] });
```

```tsx
// src/main.tsx
import { BncApp } from '@bncui/ui';
import { createRoot } from 'react-dom/client';
import config from './bnc.config';

createRoot(document.getElementById('root')!).render(<BncApp config={config} />);
```

## Configuration

```tsx
// src/bnc.config.tsx
import { defineConfig } from '@bncui/ui';
import { restDataProvider } from '@bncui/ui/providers/rest';
import { reactRouter } from '@bncui/ui/router/react-router';
import { products } from './resources/products';
import { theme } from './theme';

export default defineConfig({
  app: { name: 'Back-office', logo: '/logo.svg' },
  theme,
  router: reactRouter(),
  dataProvider: restDataProvider({ apiUrl: import.meta.env.VITE_API_URL }),
  authProvider, // optionnel
  resources: [products],
  routes: [{ path: '/reports', component: Reports, label: 'Rapports', access: ['admin'] }],
  i18n: { defaultLocale: 'fr', locales: { fr: { messages: fr }, en: { messages: en } } },
});
```

| Clé                | Rôle                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------- |
| `app`              | nom et logo                                                                           |
| `theme`            | couleur, rayon, police, mode par défaut, tokens antd                                  |
| `router`           | `reactRouter()` (options `mode: 'browser' \| 'hash' \| 'memory'`, `basename`)         |
| `dataProvider`     | accès aux données ; `dataProviders` pour en ajouter d'autres, par nom                 |
| `authProvider`     | connexion, identité, rôles ; sans lui, l'app est ouverte                              |
| `resources`        | les resources (`defineResource`)                                                      |
| `routes`           | pages écrites à la main, ajoutées au menu si elles ont un `label`                     |
| `home`             | page d'accueil : `true`, un composant, ou `false`                                     |
| `pages`            | remplace login, profil, paramètres, 404 ou 403                                        |
| `i18n`             | langues, traductions du projet, surcharges                                            |
| `formats.currency` | devise des champs `money` (défaut : EUR)                                              |
| `layout`           | `variant: 'floating'` (sidebar flottante), `siderAction`, `siderFooter`, `menuBadges` |

## Resources

```tsx
import { ShoppingOutlined } from '@ant-design/icons';
import { defineResource } from '@bncui/ui';

export const products = defineResource<Product>({
  name: 'products',
  icon: <ShoppingOutlined />,
  menu: { group: 'catalog', order: 10 },
  recordTitle: (product) => product.name,
  fields: {
    name: { type: 'text', required: true, sortable: true, searchable: true },
    price: { type: 'money', required: true, sortable: true, filterable: true },
    status: {
      type: 'select',
      filterable: true,
      options: [{ value: 'draft' }, { value: 'published', color: 'green' }],
    },
    categoryId: { type: 'relation', relation: 'category', filterable: true },
    promoPrice: { type: 'money', visibleWhen: (values) => values.featured === true },
  },
  relations: { category: { type: 'belongsTo', resource: 'categories', foreignKey: 'categoryId' } },
  list: { defaultSort: { field: 'name', order: 'asc' }, export: true },
  create: {
    mode: 'drawer',
    steps: [
      { title: 'general', fields: ['name', 'categoryId'] },
      { title: 'pricing', fields: ['price', 'promoPrice'] },
    ],
  },
  actions: { row: ['show', 'edit', 'delete'], bulk: ['delete'] },
  access: { delete: ['admin'], create: ['admin', 'editor'] },
});
```

- **Champs** : `text`, `textarea`, `number`, `money`, `email`, `url`, `password`, `select`, `multiselect`, `boolean`, `date`, `datetime`, `relation`, `upload`, `image`, `tags`, `custom`. Chacun a sa saisie, son affichage et son filtre.
- **Filtres** : déduits du type. Liste à cocher pour `select` et `boolean`, plage pour `number` et `money`, période pour les dates, choix des enregistrements liés pour `relation`, texte sinon.
- **Pages** : `list`, `create`, `edit` et `show` prennent une configuration, un composant qui remplace la page générée, ou `false` pour la retirer. Création et édition s'ouvrent en page, en modale ou en tiroir.
- **Validation** : règles antd (`rules`) ou un schéma Standard Schema (Zod, Valibot…) via `create.schema`. Les erreurs 422 du serveur s'affichent sous les champs.
- **Libellés** : clé `resources.<name>.fields.<champ>` dans les traductions du projet, sinon le nom du champ mis en forme.

## Composants

Pour une page écrite à la main, les mêmes briques, pilotées par une resource :

| Composant               | Rôle                                                                        |
| ----------------------- | --------------------------------------------------------------------------- |
| `ResourceTable`         | tableau avec barre de filtres ; cartes et filtres en tiroir sur mobile      |
| `DataTable`             | tableau, filtres dans les en-têtes (`filterBar` pour la barre)              |
| `ResourceFilters`       | barre de filtres seule ; `toCrudFilters()` pour l'envoyer à `useList`       |
| `ResourceSelect`        | liste des enregistrements, recherche côté serveur, choix simple ou multiple |
| `ResourceForm`          | formulaire de création ou d'édition, avec envoi et notifications            |
| `ResourceDetails`       | fiche d'un enregistrement                                                   |
| `ResourceValue`         | une valeur affichée selon son champ                                         |
| `ResourceStat`          | nombre d'enregistrements, avec filtres                                      |
| `FormBuilder`           | formulaire à partir de définitions de champs                                |
| `StatCard`, `ChartCard` | cartes de dashboard (`ChartCard` suit le thème de `@ant-design/charts`)     |
| `ResourceTaskBoard`     | dashboard de tâches branché sur une resource                                |
| `TaskBoard`             | le même, avec vos propres données                                           |

Les hooks `useList`, `useOne`, `useMany`, `useCreate`, `useUpdate`, `useDelete`… (TanStack Query) donnent accès aux données.

### Dashboard de tâches

Colonnes avec glisser-déposer, liste, calendrier, fichiers, et fiche détaillée (sous-tâches, commentaires, pièces jointes).

```tsx
<DashboardLayout variant="floating">
  <ResourceTaskBoard
    resource="tasks"
    columns={[
      { key: 'todo', title: 'À faire', icon: '✏️' },
      { key: 'done', title: 'Terminé', icon: '✅', done: true },
    ]}
    people={[{ id: 1, name: 'Nina Martin' }]}
  />
</DashboardLayout>
```

- `status` d'une tâche correspond à `key` d'une colonne ; `order` garde sa position. Si votre API a d'autres noms de champs, passez `toTask` et `toRecord`.
- Ajouter, modifier et supprimer suivent les droits `create`, `edit` et `delete` de la resource. L'ajout de pièces jointes demande un data provider avec `upload`.
- Une page qui contient elle-même `DashboardLayout` se déclare avec `layout: false` dans `routes`. Pour toute l'application, utilisez plutôt `layout: { variant: 'floating' }` dans la configuration.
- Au clavier et sur écran tactile, une tâche change de colonne avec le champ Statut de sa fiche.

## Paiements (CoinnectivePay)

`<PaymentButton orderId={order.id} />` propose USDT (TRC20) ou Bitcoin (Lightning), ouvre la page de paiement et suit l'état jusqu'à la confirmation. Le même bouton existe dans `@bncui/native`.

```tsx
import { defineConfig, restPaymentProvider } from '@bncui/ui';

export default defineConfig({
  // …
  paymentProvider: restPaymentProvider({ url: '/api/payments' }),
});
```

La clé API et le montant restent sur votre serveur : voir [la partie serveur](https://github.com/NamelessCed237/bnc-ui/blob/main/packages/core/README.md#paiements-avec-coinnectivepay). Pour essayer sans serveur ni argent : `demoPaymentProvider()`.

`onPaid` sert à l'affichage. Ne livrez jamais depuis le navigateur ou le téléphone, seulement depuis le `onPaid` du serveur.

## Données

- `restDataProvider({ apiUrl, headers })` : conventions json-server (`_start`, `_end`, `_sort`, `_order`, `q`, total dans `X-Total-Count`).
- `memoryDataProvider(seed, { persistKey })` : données en mémoire, gardées dans le navigateur avec `persistKey`.
- `fromRefineDataProvider(provider)` (`@bncui/ui/providers/refine`) : réutilise un data provider Refine existant.
- Toute autre API : implémenter l'interface `DataProvider` (`getList`, `getOne`, `create`, `update`, `deleteOne`, et en option `getMany`, `updateMany`, `deleteMany`, `upload`, `custom`).

## Authentification et rôles

```ts
const authProvider: AuthProvider = {
  login: async ({ email, password }) => ({ success: await api.login(email, password) }),
  logout: () => api.logout(),
  check: async () => ({ authenticated: await api.hasSession() }),
  getIdentity: () => api.me(),
  getRoles: async () => (await api.me()).roles,
};
```

Les règles `access` des resources et des routes listent les rôles autorisés, ou prennent une fonction. `can` dans l'authProvider remplace entièrement ces règles. Les boutons et entrées de menu non autorisés sont masqués, et les pages renvoient 403.

### Champs et colonnes selon les rôles

Chaque champ peut limiter qui le voit et qui le modifie :

```ts
fields: {
  // Caché aux lecteurs ; les éditeurs le voient en lecture seule, seul l'admin le modifie.
  stock: { type: 'number', access: { view: ['admin', 'editor'], edit: ['admin'] } },
  // Une règle seule vaut pour la lecture et la modification.
  margin: { type: 'money', access: ['admin'] },
},
```

Un champ invisible disparaît partout : colonnes, filtres, recherche, tri, cartes mobiles, fiche détail, export et formulaires. Un champ en lecture seule s'affiche désactivé dans le formulaire et n'est pas envoyé au serveur. Ces règles servent l'affichage : le serveur doit aussi refuser les champs interdits.

Le bouton « Colonnes » du tableau permet à l'utilisateur de choisir ses colonnes parmi celles que ses rôles lui permettent de voir. Le choix est gardé sur l'appareil. Une colonne déclarée `{ field: 'featured', defaultHidden: true }` est proposée mais masquée au départ. `list.columnSettings: false` retire le bouton.

## Langues

Français et anglais sont inclus. Le projet ajoute ses textes, une langue ou une surcharge :

```ts
i18n: {
  defaultLocale: 'fr',
  locales: {
    fr: { messages: fr },
    es: {
      label: 'Español',
      messages: () => import('./locales/es'),
      antd: () => import('antd/locale/es_ES'),
      dayjs: () => import('dayjs/locale/es'),
    },
    ar: { label: 'العربية', messages: () => import('./locales/ar'), dir: 'rtl' },
  },
  overrides: { fr: { common: { save: 'Valider' } } },
}
```

Une clé absente retombe sur la langue de secours (`fallbackLocale`). `dir: 'rtl'` retourne la mise en page.

## Thème

```ts
export const theme = {
  primaryColor: '#4f46e5',
  secondaryColor: '#0d9488', // liens et éléments mis en avant
  borderRadius: 8,
  defaultMode: 'system', // 'light' | 'dark' | 'system'
  tokens: { colorSuccess: '#16a34a' },
  darkTokens: { colorBgLayout: '#0b0d12' },
} satisfies ThemeOptions;
```

Le même objet va dans `bnc.config.tsx` et dans le plugin Vite `bnc({ theme })`, qui pose le mode avant le premier rendu.

### Couleurs choisies par l'utilisateur

La page Paramètres contient une section « Couleurs » : thèmes prêts à l'emploi, palette de 18 teintes et leurs nuances, sélecteur libre pour la couleur principale et la secondaire, et génération d'un thème au hasard. Le choix s'applique tout de suite, est mémorisé dans le navigateur et passe avant les couleurs du projet. Une couleur trop claire ou trop foncée est ajustée pour que le texte reste lisible.

```ts
export const theme = {
  userColors: false, // retire la section : tout le monde garde les couleurs du projet
  colorThemes: [{ label: 'Ma marque', primary: '#0f766e', secondary: '#be185d' }], // remplace les thèmes proposés
} satisfies ThemeOptions;
```

`<ThemeCustomizer />` place cette section ailleurs ; `useThemeMode()` donne `colors` et `setColors` (`setColors({})` revient aux couleurs du projet).

## Mises à jour

Le package ne contient que du code d'exécution. La configuration, les resources, les traductions et les pages du projet vivent dans ses propres fichiers : une mise à jour de `@bncui/ui` ne les touche pas. Les changements sont listés dans le CHANGELOG ; une version majeure vient avec un guide de migration.
