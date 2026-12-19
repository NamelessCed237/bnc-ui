---
'@bnc/core': minor
'@bnc/ui': minor
'@bnc/native': minor
'@bnc/cli': minor
---

Web et mobile depuis les mêmes définitions.

- `@bnc/core` : nouveau package sans affichage (resources, données, auth, permissions, i18n, validation, hooks de liste, de formulaire et d'actions), réexporté par `@bnc/ui`.
- `@bnc/native` : nouveau package mobile (Expo Router, React Native Paper) avec écrans CRUD générés depuis les resources.
- `@bnc/ui` : icônes de resource par nom neutre (`icon: 'shopping'`), visibilité des champs et colonnes selon les rôles.
- `@bnc/cli` : `bnc init --mobile` ajoute une app Expo qui lit les mêmes resources que le web ; `make:resource --icon` accepte un nom neutre.
