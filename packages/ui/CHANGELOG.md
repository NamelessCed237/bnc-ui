# @bncui/ui

## 0.3.0

### Minor Changes

- 7de49fe: Paiements avec CoinnectivePay : balise `PaymentButton` sur le web et le mobile (USDT TRC20 et Bitcoin Lightning), option `paymentProvider`, hook `usePayment`, et module serveur `@bncui/core/server/coinnective` (création, suivi, webhook signé).
- cdbf39e: Dashboard de tâches sur le web : balises `TaskBoard` et `ResourceTaskBoard` (colonnes avec glisser-déposer, liste, calendrier, fichiers, fiche détaillée), hook `useResourceTasks`, et layout à sidebar flottante (`layout.variant: 'floating'`, `siderAction`, `siderFooter`, `menuBadges`).
- 7de49fe: L'utilisateur choisit les couleurs de l'interface dans les paramètres : thèmes prêts à l'emploi, palette, couleur libre pour la principale et la secondaire, génération au hasard. Nouvelles options de thème `secondaryColor`, `userColors` (`false` pour retirer la section) et `colorThemes`, et balise `ThemeCustomizer` sur le web et le mobile.

### Patch Changes

- Updated dependencies [7de49fe]
- Updated dependencies [cdbf39e]
- Updated dependencies [7de49fe]
  - @bncui/core@0.3.0

## 0.2.0

### Minor Changes

- 098d993: Web et mobile depuis les mêmes définitions.

  - `@bncui/core` : nouveau package sans affichage (resources, données, auth, permissions, i18n, validation, hooks de liste, de formulaire et d'actions), réexporté par `@bncui/ui`.
  - `@bncui/native` : nouveau package mobile (Expo Router, React Native Paper) avec écrans CRUD générés depuis les resources.
  - `@bncui/ui` : icônes de resource par nom neutre (`icon: 'shopping'`), visibilité des champs et colonnes selon les rôles.
  - `@bncui/cli` : `bnc init --mobile` ajoute une app Expo qui lit les mêmes resources que le web ; `make:resource --icon` accepte un nom neutre.

### Patch Changes

- Updated dependencies [098d993]
  - @bncui/core@0.2.0
