# bnc-ui

Kit UI réutilisable basé sur Ant Design 6 : dashboard, thème, i18n et resources pilotées par configuration.

> Phases 1 et 2 terminées : thème, i18n, layout, resources, routing, auth et permissions. Le playground se connecte avec `admin@demo.test`, `editor@demo.test` ou `viewer@demo.test` (mot de passe `demo`). Le plan complet est dans [docs/phase-0-plan.md](docs/phase-0-plan.md).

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
