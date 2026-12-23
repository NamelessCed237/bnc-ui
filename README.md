# bnc-ui

Kit pour écrire une fois ses resources (champs, relations, droits, traductions) et en tirer un dashboard web (Ant Design 6) et une app mobile iOS et Android (Expo, React Native Paper).

| Package                                      | Rôle                                                                               |
| -------------------------------------------- | ---------------------------------------------------------------------------------- |
| [`@bncui/core`](packages/core/README.md)     | sans affichage : resources, données, auth, permissions, i18n, validation           |
| [`@bncui/ui`](packages/ui/README.md)         | web : layout, tableaux, formulaires, pages CRUD (Ant Design) ; réexporte le core   |
| [`@bncui/native`](packages/native/README.md) | mobile : tiroir, écrans CRUD (Expo Router, React Native Paper) ; réexporte le core |
| [`@bncui/cli`](packages/cli/README.md)       | `bnc init` pour créer un projet, `bnc make:resource` pour une resource             |

## Démarrer un dashboard

```bash
npx @bncui/cli init mon-dashboard
cd mon-dashboard
npm run dev
```

Le projet démarre avec une resource « contacts » et ses données, gardées dans le navigateur. Pour en ajouter une :

```bash
npx bnc make:resource products name:text:required price:money 'status:select=draft|published'
```

## Web et mobile

```bash
npx @bncui/cli init mon-app --mobile
cd mon-app
npm run dev      # dashboard web
npm run mobile   # app Expo : Expo Go sur le téléphone, émulateur, ou « w » pour le navigateur
```

Les deux apps lisent les mêmes fichiers : `src/resources/`, `src/locales/`, `src/shared.ts`. Chaque plateforme n'a que sa configuration d'affichage : `src/bnc.config.tsx` pour le web, `src/native.config.ts` et `app/` pour le mobile.

Mesuré sur un projet `npm create vite` vierge : `init`, installation et build en moins de 6 minutes, l'installation npm prenant l'essentiel du temps.

## Structure du dépôt

| Dossier           | Rôle                                                       |
| ----------------- | ---------------------------------------------------------- |
| `packages/core`   | le package `@bncui/core`                                   |
| `packages/ui`     | le package `@bncui/ui`                                     |
| `packages/native` | le package `@bncui/native`                                 |
| `packages/cli`    | le package `@bncui/cli`                                    |
| `apps/shared`     | resources, langues, auth et données de la démo             |
| `apps/playground` | app Vite qui consomme le package comme un vrai projet hôte |
| `apps/mobile`     | app Expo qui lit les mêmes resources que le playground     |
| `docs`            | plan et décisions                                          |

## Développer

```bash
pnpm install
pnpm --filter @bncui/ui build   # une première fois
pnpm dev                       # package en watch + playground sur http://localhost:5173
```

```bash
pnpm mobile                    # build core + native, puis app Expo (touche « w » : navigateur)
```

Le playground tourne sur un faux backend MSW, l'app mobile sur des données en mémoire. On s'y connecte avec `admin@demo.test`, `editor@demo.test` ou `viewer@demo.test`, mot de passe `demo`.

## Vérifier

```bash
pnpm check   # build, lint, typecheck, tests, format
pnpm e2e     # tests Playwright du playground
```

`pnpm e2e` utilise Chromium, à installer une fois avec `pnpm --filter playground exec playwright install chromium`. Avec `PW_CHANNEL=msedge` ou `PW_CHANNEL=chrome`, il utilise un navigateur déjà installé.

## Publier

Les versions sont gérées par [Changesets](https://github.com/changesets/changesets). `@bncui/core`, `@bncui/ui`, `@bncui/native` et `@bncui/cli` sortent toujours ensemble, à la même version.

1. Dans chaque PR qui change un package : `pnpm changeset`, choisir patch, minor ou major et décrire le changement.
2. Sur `main`, le workflow `release.yml` ouvre une PR « Version Packages » qui monte les versions et met à jour les CHANGELOG.
3. Fusionner cette PR publie les quatre packages sur npm.

Le workflow publie sans jeton npm, par le Trusted Publishing : sur npmjs.com, chaque package (Settings → Trusted Publisher) déclare le dépôt `NamelessCed237/bnc-ui` et le fichier `release.yml`, avec « Allow npm publish » coché. Un nouveau package doit être publié une première fois à la main (`pnpm release`), puis recevoir ce réglage.

## Licence

MIT
