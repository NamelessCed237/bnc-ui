---
'@bncui/core': minor
'@bncui/ui': minor
'@bncui/native': minor
'@bncui/cli': minor
---

Web et mobile depuis les mêmes définitions.

- `@bncui/core` : nouveau package sans affichage (resources, données, auth, permissions, i18n, validation, hooks de liste, de formulaire et d'actions), réexporté par `@bncui/ui`.
- `@bncui/native` : nouveau package mobile (Expo Router, React Native Paper) avec écrans CRUD générés depuis les resources.
- `@bncui/ui` : icônes de resource par nom neutre (`icon: 'shopping'`), visibilité des champs et colonnes selon les rôles.
- `@bncui/cli` : `bnc init --mobile` ajoute une app Expo qui lit les mêmes resources que le web ; `make:resource --icon` accepte un nom neutre.
