# Phase 0 : plan de `bnc-ui`

> Statut : **proposition, en attente de validation**. Aucun code n'est écrit avant ton accord.
> Versions relevées sur npm le 16/12/2026.

## 1. Versions retenues

| Brique | Version | Rôle |
|---|---|---|
| antd | 6.7.4 | composants, tokens, ConfigProvider |
| @ant-design/icons | 6.3.4 | icônes |
| React / React DOM | 19.3.1 | peerDependency (`^19`) |
| react-router | 8.5.4 | routing de l'adaptateur par défaut |
| @tanstack/react-query | 5.108.7 | cache et état des requêtes |
| i18next / react-i18next | 27.2.13 / 18.0.3 | i18n |
| dayjs | 1.11.23 | dates (déjà utilisé par antd) |
| @ant-design/charts | 2.6.7 | graphiques (optionnel) |
| zod | 4.6.7 | validation par schéma (optionnel) |
| TypeScript | 7.0.2 | strict |
| tsup | 9.0.0 | build du package (ESM + .d.ts, multi-entrées) |
| Vite | 8.4.4 | playground et projets hôtes |
| Vitest / Testing Library | 5.1.2 / 16.3.3 | tests unitaires et composants |
| Playwright | 1.66.0 | parcours de bout en bout |
| MSW | 3.0.11 | faux backend REST du playground |
| Changesets | 3.2.0 | semver et changelog |
| pnpm | 9.12 (installé) | monorepo |

Avant chaque phase de code, je relirai la doc officielle d'antd 6 (migration v5 → v6, API sémantique `classNames`/`styles`, mode CSS variables) et je noterai les écarts.

## 2. Refine ou construction de zéro

**Constat bloquant** : `@refinedev/antd` (6.0.3, dernière publication en avril 2026) déclare `antd: ^5.23.0` en peerDependency, et `@refinedev/react-router` attend `react-router: ^7`. Construire au-dessus de Refine aujourd'hui, c'est démarrer sur antd 5 et react-router 7, alors que les versions stables sont antd 6 et react-router 8.

| Critère | A. Refine + @refinedev/antd | B. De zéro | C. De zéro, interfaces compatibles Refine (**recommandé**) |
|---|---|---|---|
| Versions | bloqué sur antd 5 / RR 7 tant que Refine ne suit pas | libre | libre |
| Liberté d'API | `defineResource` doit se plaquer sur `<Refine resources>` + hooks Refine | totale | totale |
| Poids | core + antd + router + kbar… | minimal | minimal |
| Effort initial | faible pour le CRUD, fort pour l'habiller en "config only" | fort | fort, mais data providers réutilisables |
| Maintenance | suivre deux rythmes de versions (antd et Refine) | à notre charge | à notre charge |
| Backends existants | data providers Refine (REST, GraphQL, Supabase, Strapi…) | à écrire | **adaptateur pour réutiliser les data providers Refine** |

**Recommandation : C.** Le package possède sa couche data (fine, au-dessus de TanStack Query) et toute son UI sur antd 6. L'interface `DataProvider` reprend la forme de celle de Refine (`getList`, `getOne`, `create`, `update`, `deleteOne`…). Un adaptateur `fromRefineDataProvider()` permet de brancher `@refinedev/supabase`, `@refinedev/graphql`, etc. sans dépendre de leur UI. On garde le meilleur de Refine (son écosystème de backends) sans son couplage à antd 5.

## 3. Autres décisions (2-3 options, recommandation en premier)

1. **Projets hôtes**
   - **Vite + React Router d'abord, routing derrière un `RouterAdapter`** (recommandé) : un dashboard d'admin n'a presque jamais besoin de SSR, et l'adaptateur garde la porte ouverte.
   - Vite et Next.js App Router dès la phase 2 : double le travail de routing, d'i18n et de thème (cssinjs côté serveur).
   - Next.js seul.
2. **i18n** : **react-i18next** (recommandé, fonctionne dans Vite et Next) ; next-intl seulement si Next devient la cible unique.
3. **Validation du FormBuilder**
   - **Règles antd par défaut + schéma zod optionnel** (recommandé) : zéro dépendance imposée, typage fort pour qui le veut.
   - zod obligatoire : un seul modèle, mais une dépendance de plus.
4. **Graphiques**
   - **@ant-design/charts en peerDependency optionnelle, exposé seulement via `@scope/ui/charts`** (recommandé) : cohérent avec les tokens antd, et un projet sans graphique ne le charge pas.
   - Recharts : plus léger, moins cohérent visuellement.
   - `ChartCard` agnostique uniquement (l'hôte passe son graphique).
5. **Lint/format** : **ESLint 10 (flat config) + Prettier** (recommandé, règles `react-hooks` officielles) ou Biome 2 (plus rapide, une seule config).
6. **Nom et registre** : à fixer par toi. Proposition : `@bncui/ui` et `@bncui/cli`, sur GitHub Packages (privé gratuit) ou npm public.

## 4. Arborescence du monorepo

```
bnc-ui/
├─ packages/
│  ├─ ui/                         → @scope/ui
│  │  └─ src/
│  │     ├─ app/                  BncApp, defineConfig, types de config
│  │     ├─ core/
│  │     │  ├─ resources/         defineResource, registre, champs
│  │     │  ├─ data/              DataProvider, hooks (useList, useOne, useCreate…), adaptateur Refine
│  │     │  ├─ auth/              AuthProvider, useIdentity, garde de routes
│  │     │  └─ access/            permissions par rôle, useCan, <Can>
│  │     ├─ router/               RouterAdapter + adaptateur react-router
│  │     ├─ theme/                ThemeProvider, useThemeMode, script anti-flash
│  │     ├─ i18n/                 init, locales fr/en, sync antd + dayjs, RTL
│  │     ├─ layout/               DashboardLayout, Sider, Header, Breadcrumb, UserMenu
│  │     ├─ components/           DataTable, FormBuilder, StatCard, ChartCard,
│  │     │                        FileUpload, ConfirmAction, Empty/Loading/ErrorState
│  │     ├─ crud/                 pages générées List/Create/Edit/Show, CrudModal, CrudDrawer
│  │     ├─ pages/                Login, Profile, Settings, NotFound, Forbidden, Home
│  │     ├─ providers/rest/       restDataProvider (défaut)
│  │     └─ charts/               entrée séparée (@ant-design/charts)
│  ├─ cli/                        → @scope/cli : `init`, `make:resource` + templates
│  └─ tsconfig/                   configs TS partagées (privé)
├─ apps/
│  └─ playground/                 app Vite qui consomme @scope/ui comme un hôte réel
│     ├─ src/resources/           products, categories, users
│     ├─ src/locales/es.ts        preuve d'ajout de langue côté hôte
│     ├─ src/mocks/               handlers MSW
│     └─ e2e/                     tests Playwright
├─ .changeset/
├─ docs/
└─ pnpm-workspace.yaml
```

Points d'entrée publiés (`exports`) : `@scope/ui`, `@scope/ui/charts`, `@scope/ui/providers/rest`, `@scope/ui/router/react-router`, `@scope/ui/locales/*`. Le build est en ESM avec `sideEffects: false` pour le tree-shaking.

## 5. API publique

### 5.1 Config du projet hôte : `src/bnc.config.ts`

```ts
import { defineConfig } from '@scope/ui';
import { restDataProvider } from '@scope/ui/providers/rest';
import { reactRouter } from '@scope/ui/router/react-router';
import { authProvider } from './auth';
import { products, categories } from './resources';

export default defineConfig({
  app: { name: 'Mon App', logo: '/logo.svg' },
  router: reactRouter(),
  theme: {
    primaryColor: '#1677ff',
    borderRadius: 8,
    fontFamily: 'Inter, system-ui, sans-serif',
    defaultMode: 'system',            // 'light' | 'dark' | 'system'
    tokens: {},                       // Partial<AliasToken> pour aller plus loin
    components: {},                   // surcharges par composant antd
  },
  i18n: {
    defaultLocale: 'fr',
    fallbackLocale: 'en',
    locales: {
      es: {                           // nouvelle langue, déclarée côté hôte
        label: 'Español',
        messages: () => import('./locales/es'),
        antd: () => import('antd/locale/es_ES'),
        dayjs: () => import('dayjs/locale/es'),
        dir: 'ltr',
      },
    },
    overrides: { fr: { common: { save: 'Valider' } } },
  },
  dataProvider: restDataProvider({ apiUrl: import.meta.env.VITE_API_URL }),
  dataProviders: {},                  // providers nommés supplémentaires
  authProvider,
  resources: [products, categories],
  home: true,                         // accueil par défaut, ou un composant
  routes: [],                         // routes écrites à la main
});
```

`src/main.tsx` se réduit à :

```tsx
import { createRoot } from 'react-dom/client';
import { BncApp } from '@scope/ui';
import config from './bnc.config';

createRoot(document.getElementById('root')!).render(<BncApp config={config} />);
```

### 5.2 `defineResource`

```ts
function defineResource<T extends BaseRecord>(def: ResourceDefinition<T>): Resource<T>;

interface ResourceDefinition<T extends BaseRecord> {
  name: string;                                // 'products' → /products, clés i18n resources.products.*
  path?: string;
  icon?: ReactNode;
  label?: I18nText;                            // clé i18n ou { fr, en, … }
  menu?: { order?: number; group?: string; parent?: string; hidden?: boolean };
  idField?: keyof T & string;                  // défaut 'id'
  recordTitle?: (record: T) => string;         // breadcrumb, titres, confirmations
  dataProvider?: string;                       // nom d'un provider de config.dataProviders

  fields: FieldMap<T>;                         // chaque champ déclaré une seule fois

  list?: ListConfig<T> | ComponentType | false;      // config → page générée ; composant → page à la main
  create?: FormConfig<T> | ComponentType | false;
  edit?: FormConfig<T> | ComponentType | false;
  show?: ShowConfig<T> | ComponentType | false;

  actions?: {
    row?: Array<'show' | 'edit' | 'delete' | ActionConfig<T>>;
    bulk?: Array<'delete' | BulkActionConfig<T>>;
    toolbar?: Array<'create' | 'export' | ToolbarActionConfig>;
  };
  relations?: Record<string, RelationConfig>;  // belongsTo / hasMany
  access?: AccessConfig<T>;                    // par action : rôles ou fonction
}

type FieldMap<T> = { [K in keyof T]?: FieldConfig<T, K> };

interface FieldConfig<T, K extends keyof T> {
  type: 'text' | 'textarea' | 'number' | 'money' | 'email' | 'url' | 'password'
      | 'select' | 'multiselect' | 'boolean' | 'date' | 'datetime'
      | 'relation' | 'upload' | 'image' | 'tags' | 'custom';
  label?: I18nText;                            // défaut : resources.<name>.fields.<key>
  required?: boolean;
  rules?: Rule[];                              // règles antd
  options?: Option[] | (() => Promise<Option[]>);
  relation?: string;                           // nom de la relation pour type 'relation'
  visibleWhen?: (values: Partial<T>) => boolean;
  sortable?: boolean;
  filterable?: boolean | 'select' | 'range' | 'date-range';
  searchable?: boolean;
  render?: (value: T[K], record: T) => ReactNode;          // affichage table/show
  input?: (props: FieldInputProps<T[K]>) => ReactNode;     // saisie sur mesure
}

interface ListConfig<T> {
  columns: Array<keyof T | ColumnConfig<T>>;
  defaultSort?: { field: keyof T; order: 'asc' | 'desc' };
  pageSize?: number;
  export?: boolean | { formats: Array<'csv' | 'xlsx'> };
}

interface FormConfig<T> {
  fields?: Array<keyof T>;                      // défaut : tous les champs éditables
  steps?: Array<{ title: I18nText; fields: Array<keyof T> }>;
  schema?: ZodType<Partial<T>>;
  mode?: 'page' | 'modal' | 'drawer';
}

type AccessConfig<T> = Partial<Record<
  'list' | 'show' | 'create' | 'edit' | 'delete' | 'export' | string,
  string[] | ((ctx: { roles: string[]; record?: T }) => boolean)
>>;
```

Choix de conception clé : **les champs sont déclarés une seule fois** dans `fields`. Le tableau, les filtres, le formulaire et la page show y font référence par leur nom. C'est ce qui permet une resource complète en moins de 100 lignes.

### 5.3 `DataProvider` (forme compatible Refine)

```ts
interface DataProvider {
  getList<T>(p: {
    resource: string;
    pagination: { current: number; pageSize: number };
    sorters: Array<{ field: string; order: 'asc' | 'desc' }>;
    filters: Filter[];                // { field, operator: 'eq'|'contains'|'in'|'gte'|'lte'|…, value }
    search?: string;
    meta?: Record<string, unknown>;
  }): Promise<{ data: T[]; total: number }>;
  getOne<T>(p: { resource: string; id: Id; meta? }): Promise<{ data: T }>;
  getMany?<T>(p: { resource: string; ids: Id[]; meta? }): Promise<{ data: T[] }>;
  create<T>(p: { resource: string; variables: Partial<T>; meta? }): Promise<{ data: T }>;
  update<T>(p: { resource: string; id: Id; variables: Partial<T>; meta? }): Promise<{ data: T }>;
  deleteOne<T>(p: { resource: string; id: Id; meta? }): Promise<{ data: T }>;
  deleteMany?(p: { resource: string; ids: Id[]; meta? }): Promise<void>;
  upload?(p: { file: File; resource?: string }): Promise<{ url: string }>;
  custom?<T>(p: { url: string; method: string; body?: unknown; query?: unknown }): Promise<{ data: T }>;
}
```

### 5.4 `AuthProvider`

```ts
interface AuthProvider {
  login(params: Record<string, unknown>): Promise<{ success: boolean; redirectTo?: string; error?: Error }>;
  logout(): Promise<{ redirectTo?: string }>;
  check(): Promise<{ authenticated: boolean; redirectTo?: string }>;
  getIdentity(): Promise<Identity | null>;     // { id, name, email?, avatar? }
  getRoles?(): Promise<string[]>;
  can?(p: { resource: string; action: string; record?: unknown }): Promise<boolean>; // remplace les règles par rôle
  onError?(error: unknown): Promise<{ logout?: boolean }>;
  updateProfile?(values: Partial<Identity>): Promise<void>;
}
```

Les permissions filtrent à la fois le menu, les routes (page 403), les actions et les boutons.

## 6. Exemple : resource « Produits » (86 lignes, interface TypeScript comprise)

```tsx
// src/resources/products.tsx
import { ShoppingOutlined } from '@ant-design/icons';
import { defineResource } from '@scope/ui';

export interface Product {
  id: number;
  name: string;
  sku: string;
  description?: string;
  price: number;
  stock: number;
  status: 'draft' | 'published' | 'archived';
  categoryId: number;
  featured: boolean;
  promoPrice?: number;
  images: string[];
  publishedAt?: string;
}

export const products = defineResource<Product>({
  name: 'products',
  icon: <ShoppingOutlined />,
  menu: { order: 10, group: 'catalog' },
  recordTitle: (p) => p.name,

  fields: {
    name: { type: 'text', required: true, sortable: true, searchable: true },
    sku: { type: 'text', required: true, searchable: true },
    description: { type: 'textarea' },
    price: { type: 'money', required: true, sortable: true, filterable: 'range' },
    stock: { type: 'number', sortable: true, rules: [{ type: 'number', min: 0 }] },
    status: {
      type: 'select',
      filterable: true,
      options: ['draft', 'published', 'archived'], // libellés via resources.products.status.*
    },
    categoryId: { type: 'relation', relation: 'category', filterable: true },
    featured: { type: 'boolean', filterable: true },
    promoPrice: { type: 'money', visibleWhen: (v) => v.featured === true },
    images: { type: 'upload' },
    publishedAt: { type: 'datetime', sortable: true, filterable: 'date-range' },
  },

  relations: {
    category: { type: 'belongsTo', resource: 'categories', foreignKey: 'categoryId', labelField: 'name' },
  },

  list: {
    columns: ['name', 'sku', 'categoryId', 'price', 'stock', 'status', 'publishedAt'],
    defaultSort: { field: 'publishedAt', order: 'desc' },
    export: { formats: ['csv', 'xlsx'] },
  },

  create: {
    mode: 'drawer',
    steps: [
      { title: 'products.steps.general', fields: ['name', 'sku', 'categoryId', 'description'] },
      { title: 'products.steps.pricing', fields: ['price', 'stock', 'featured', 'promoPrice'] },
      { title: 'products.steps.media', fields: ['images', 'status', 'publishedAt'] },
    ],
  },
  edit: { mode: 'drawer' },   // réutilise les mêmes étapes
  show: {},

  actions: {
    row: ['show', 'edit', 'delete',
      {
        key: 'publish',
        icon: 'check',
        hidden: (p) => p.status === 'published',
        confirm: true,
        onClick: ({ record, update }) => update({ status: 'published' }),
      },
    ],
    bulk: ['delete', { key: 'archive', confirm: true, onClick: ({ ids, updateMany }) => updateMany(ids, { status: 'archived' }) }],
    toolbar: ['create', 'export'],
  },

  access: {
    list: ['admin', 'editor', 'viewer'],
    create: ['admin', 'editor'],
    edit: ['admin', 'editor'],
    delete: ['admin'],
    publish: ['admin', 'editor'],
  },
});
```

Puis une ligne dans `bnc.config.ts` (`resources: [products, …]`) : routes `/products`, `/products/:id`, entrée de menu, breadcrumb et pages CRUD sont générés. Pour remplacer une page : `list: MyProductList`.

## 7. Thème, i18n, mises à jour

- **Thème** : `ThemeProvider` construit le `ConfigProvider` (algorithme `darkAlgorithm`/`defaultAlgorithm`, tokens issus de la config). Le choix est mémorisé dans `localStorage`, et le mode « système » suit `prefers-color-scheme`. **Anti-flash** : le package exporte un petit script inline que `init` insère dans `index.html` ; il pose `data-theme` et `color-scheme` avant le rendu de React.
- **i18n** : le package fournit `fr` et `en`, et le type `Messages` qui en dérive. Une langue hôte (`es.ts`) est typée `DeepPartial<Messages>` : TypeScript signale les clés inconnues, et les clés manquantes retombent sur `fallbackLocale`. Les locales antd et dayjs sont chargées à la demande. `dir: 'rtl'` règle `ConfigProvider direction` et `<html dir>`.
- **Mises à jour sans écrasement** : le package ne contient que du code d'exécution. Tout ce qui est propre au projet vit dans des fichiers que l'hôte possède (`bnc.config.ts`, `resources/`, `locales/`, pages custom). `init` et `make:resource` créent des fichiers **seulement s'ils n'existent pas** et ne les régénèrent jamais. Une version majeure s'accompagnera d'un guide de migration (et d'un codemod si besoin).

## 8. Découpage des phases suivantes

| Phase | Contenu | Test de validation |
|---|---|---|
| 1 | monorepo pnpm, package `ui` (build tsup, exports), playground Vite, ThemeProvider + anti-flash, i18n fr/en/es, CI locale (build, lint, typecheck, test) | le playground bascule light/dark/système et fr/en/es sans flash ni rechargement |
| 2 | layout, registre de resources, adaptateur react-router, authProvider, permissions, pages login/profil/paramètres/404/403, accueil | connexion avec un faux compte, menu filtré selon le rôle, mobile |
| 3 | DataTable, FormBuilder, pages CRUD générées, modal/drawer, export, MSW, resource Produits complète | CRUD Produits complet dans le playground, tests composants + e2e |
| 4 | CLI `init` / `make:resource`, Changesets, publication, README | projet Vite vierge → dashboard en < 10 min |
