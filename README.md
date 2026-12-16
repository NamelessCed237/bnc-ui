# bnc-ui

Kit UI réutilisable basé sur Ant Design 6 : dashboard, thème, i18n et resources pilotées par configuration.

> Phases 1 à 3 terminées : thème, i18n, layout, resources, routing, auth, permissions, couche de données (REST, mémoire, Refine), DataTable, FormBuilder et pages CRUD générées. Le playground tourne sur un faux backend MSW ; on s'y connecte avec `admin@demo.test`, `editor@demo.test` ou `viewer@demo.test` (mot de passe `demo`). Tests e2e : `pnpm e2e` (`PW_CHANNEL=msedge` pour utiliser un navigateur déjà installé). Le plan complet est dans [docs/phase-0-plan.md](docs/phase-0-plan.md).

## Structure

| Dossier           | Rôle                                                       |
| ----------------- | ---------------------------------------------------------- |
| `packages/ui`     | le package `@bnc/ui`                                       |
| `apps/playground` | app Vite qui consomme le package comme un vrai projet hôte |
| `docs`            | plan et décisions                                          |

## Développer

```bash
pnpm install
pnpm --filter @bnc/ui build   # une première fois
pnpm dev                       # package en watch + playground sur http://localhost:5173
```

## Vérifier

```bash
pnpm check   # build, lint, typecheck, tests, format
```
