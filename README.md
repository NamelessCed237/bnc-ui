# bnc-ui

Kit UI réutilisable basé sur Ant Design 6 : dashboard, thème, i18n et resources pilotées par configuration.

> Phase 1 terminée : monorepo, package `@bnc/ui` (thème + i18n) et playground. Le plan complet est dans [docs/phase-0-plan.md](docs/phase-0-plan.md).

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
