# bnc-ui

Kit UI réutilisable basé sur Ant Design 6 : dashboard, thème, i18n et resources pilotées par configuration.

| Package                              | Rôle                                                                   |
| ------------------------------------ | ---------------------------------------------------------------------- |
| [`@bnc/ui`](packages/ui/README.md)   | le kit : layout, resources, tableaux, formulaires, données, auth, i18n |
| [`@bnc/cli`](packages/cli/README.md) | `bnc init` pour créer un projet, `bnc make:resource` pour une resource |

## Démarrer un dashboard

```bash
npx @bnc/cli init mon-dashboard
cd mon-dashboard
npm run dev
```

Le projet démarre avec une resource « contacts » et ses données, gardées dans le navigateur. Pour en ajouter une :

```bash
npx bnc make:resource products name:text:required price:money 'status:select=draft|published'
```

Mesuré sur un projet `npm create vite` vierge : `init`, installation et build en moins de 6 minutes, l'installation npm prenant l'essentiel du temps.

## Structure du dépôt

| Dossier           | Rôle                                                       |
| ----------------- | ---------------------------------------------------------- |
| `packages/ui`     | le package `@bnc/ui`                                       |
| `packages/cli`    | le package `@bnc/cli`                                      |
| `apps/playground` | app Vite qui consomme le package comme un vrai projet hôte |
| `docs`            | plan et décisions                                          |

## Développer

```bash
pnpm install
pnpm --filter @bnc/ui build   # une première fois
pnpm dev                       # package en watch + playground sur http://localhost:5173
```

Le playground tourne sur un faux backend MSW. On s'y connecte avec `admin@demo.test`, `editor@demo.test` ou `viewer@demo.test`, mot de passe `demo`.

## Vérifier

```bash
pnpm check   # build, lint, typecheck, tests, format
pnpm e2e     # tests Playwright du playground
```

`pnpm e2e` utilise Chromium, à installer une fois avec `pnpm --filter playground exec playwright install chromium`. Avec `PW_CHANNEL=msedge` ou `PW_CHANNEL=chrome`, il utilise un navigateur déjà installé.

## Publier

Les versions sont gérées par [Changesets](https://github.com/changesets/changesets). `@bnc/ui` et `@bnc/cli` sortent toujours ensemble, à la même version.

1. Dans chaque PR qui change un package : `pnpm changeset`, choisir patch, minor ou major et décrire le changement.
2. Sur `main`, le workflow `release.yml` ouvre une PR « Version Packages » qui monte les versions et met à jour les CHANGELOG.
3. Fusionner cette PR publie les deux packages sur npm.

Le workflow a besoin d'un secret `NPM_TOKEN` (jeton npm « Automation » avec droit de publication sur le scope `@bnc`) dans les réglages du dépôt GitHub. Pour publier à la main : `pnpm release`.

## Licence

MIT
