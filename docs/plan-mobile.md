# Plan : web et mobile avec les mêmes définitions

## Objectif

Un projet décrit une seule fois ses resources, son API, son authentification, ses rôles et ses traductions. Il en tire :

- un dashboard web (Ant Design, ce qui existe aujourd'hui) ;
- une application mobile iOS et Android (Expo + React Native Paper).

Ce qui est partagé, c'est la description du métier. L'affichage reste natif sur chaque plateforme : Ant Design ne fonctionne que dans un navigateur, et un tableau web n'est pas une bonne interface sur téléphone.

## Décisions validées

| Sujet        | Choix                                                                             |
| ------------ | --------------------------------------------------------------------------------- |
| Architecture | un core partagé, un package de rendu par plateforme                               |
| Mobile       | Expo (Expo Router) + React Native Paper (Material Design 3, maintenu)             |
| Web          | `@bncui/ui` reste sur Ant Design ; aucun changement cassant pour un projet existant |

## Packages

```
packages/
├─ core/     → @bncui/core   : sans balise ni CSS, utilisable partout
├─ ui/       → @bncui/ui     : rendu web (Ant Design), réexporte @bncui/core
├─ native/   → @bncui/native : rendu mobile (React Native Paper, Expo Router)
└─ cli/      → @bncui/cli
apps/
├─ shared/      définitions de l'exemple (resources, API, auth, traductions)
├─ playground/  app web qui les utilise
└─ mobile/      app Expo qui les utilise
```

### @bncui/core (déplacé depuis @bncui/ui, sans réécriture)

- `defineResource`, types des champs, relations, actions, règles d'accès, registre ;
- couche de données : `DataProvider`, hooks `useList`, `useOne`… (TanStack Query), providers REST, mémoire et Refine ;
- authentification et permissions (`AuthProvider`, `useAuth`, `useCan`) ;
- i18n (i18next) avec les messages fr et en, formats de nombres, montants et dates (`Intl`) ;
- validation (règles et Standard Schema), filtres déduits des types (`filterKind`, `toCrudFilters`), libellés ;
- interface de routing (`RouterAdapter`) et interface de stockage (`StorageAdapter`).

Les 5 points qui dépendent aujourd'hui du web deviennent des adaptateurs :

| Aujourd'hui                                     | Demain                                                                                                              |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| règles de champ typées `FormRule` d'Ant Design  | type `FieldRule` du core (même forme : required, pattern, min, max, type, message, validator)                       |
| locales Ant Design chargées par l'i18n          | chargées par `@bncui/ui` seulement                                                                                    |
| `localStorage` (langue, thème, données mémoire) | `StorageAdapter` : localStorage sur le web, AsyncStorage sur mobile                                                 |
| `document.documentElement.lang/dir`             | fait par `@bncui/ui` ; sur mobile, `I18nManager` pour le RTL                                                          |
| icônes Ant Design dans les resources            | nom d'icône neutre (`icon: 'shopping'`), traduit par chaque plateforme ; un élément React reste accepté pour le web |

### @bncui/native

- `<BncNativeApp config={…} />` avec Expo Router : menu latéral (drawer) construit depuis les resources et leurs droits, accueil, connexion, profil, réglages (thème, langue).
- Thème Paper construit depuis le même `theme` (couleur principale, rayon, clair, sombre ou système).
- Écrans générés pour chaque resource :
  - liste : cartes, recherche, filtres déduits des types dans une feuille du bas, tri, chargement au défilement, tirer pour actualiser ;
  - formulaire : un composant de saisie par type de champ (texte, nombre, montant, select, booléen, date, relation, tags), étapes, champs conditionnels, erreurs serveur ;
  - fiche détail, relations, actions par ligne et groupées, confirmation, permissions.
- Composants pour les écrans écrits à la main : `ResourceTable`, `ResourceForm`, `ResourceSelect`, `ResourceDetails`, `ResourceStat`, `ResourceValue`, `StatCard`.
- Pas dans la première version mobile : export CSV/XLSX, envoi d'images (prévu avec expo-image-picker), graphiques.

## Ce que le projet écrit

```ts
// shared/resources/products.ts : utilisé tel quel par le web et le mobile
export const products = defineResource<Product>({
  name: 'products',
  icon: 'shopping',
  fields: { name: { type: 'text', required: true }, price: { type: 'money' } },
});
```

Le web ajoute seulement sa configuration d'affichage (`bnc.config.tsx` avec `reactRouter()`), le mobile la sienne (`app/_layout.tsx` avec `<BncNativeApp />`). Une colonne au rendu personnalisé ou une page écrite à la main reste propre à une plateforme.

## Étapes (validation après chacune)

| Étape | Contenu                                                                                         | Terminée quand                                                                     |
| ----- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| M1    | extraire `@bncui/core`, adaptateurs de stockage, d'icônes et de règles ; `@bncui/ui` le réexporte   | tous les tests web et e2e passent sans changer le code du playground (sauf icônes) |
| M2    | `@bncui/native` : thème Paper, i18n et RTL, connexion, navigation depuis les resources ; app Expo | l'app mobile démarre, se connecte et affiche le menu des resources                 |
| M3    | écrans mobiles générés : liste, filtres, formulaire, fiche, relations, actions, permissions     | le CRUD Produits marche sur mobile avec le même fichier de resource que le web     |
| M4    | `apps/shared`, `bnc init --mobile`, README, tests, publication des 4 packages                   | un projet vierge obtient le web et le mobile depuis les mêmes définitions          |

## Risques et limites

- **Versions** : Expo fixe ses versions de React et React Native. Le web et le mobile du monorepo devront utiliser la même version de React.
- **pnpm et Metro** : le bundler d'Expo gère pnpm, mais peut demander un réglage (`node-linker=hoisted` pour l'app mobile).
- **Vérification** : je ne peux pas lancer de simulateur iOS sous Windows. Je vérifierai le mobile avec Expo en mode web dans le navigateur, avec des tests (`@testing-library/react-native`) et, si un émulateur Android est installé, sur celui-ci. Le test sur un vrai téléphone (Expo Go) restera à faire de votre côté.
- **Tests** : les composants mobiles sont testés avec Vitest, rendus par `react-native-web` dans jsdom. Leur affichage sur iOS et Android n'est pas couvert.

## Avancement

- **M1** (fait) : `@bncui/core` extrait, web inchangé.
- **M2** (fait) : `@bncui/native` (thème Paper, i18n et RTL, stockage, connexion, tiroir depuis les
  resources, liste simple par resource) et `apps/mobile` (Expo SDK 58).
  `apps/shared` (prévu en M4) est avancé : sans lui, l'app mobile n'aurait pas pu reprendre les
  resources du playground. React est aligné sur 19.3.0 dans tout le dépôt (version fixée par Expo).
- **M3** (fait) : écrans CRUD mobiles générés (liste avec recherche, filtres, tri et actions ;
  fiche avec relations `hasMany` ; formulaire en étapes avec validation et erreurs du serveur),
  droits des rôles appliqués. La logique sans interface est passée dans `@bncui/core`
  (`useResourceForm`, `useResourceList`, `useRecordActions`, `validateField`).
- **M4** (fait) : `bnc init --mobile` crée dans un seul dossier le dashboard Vite et l'app Expo,
  branchés sur `src/shared.ts` ; `make:resource` y écrit des resources communes (`@bncui/core`,
  icône par nom). Les 4 packages sortent ensemble (Changesets). Vérifié sur un projet vierge
  installé depuis les paquets locaux : build web, typecheck des deux apps, CRUD mobile sur Expo web.
- **Balises mobiles** (fait) : prévues au départ mais absentes de M3 et M4, elles sont maintenant
  exportées par `@bncui/native` avec les noms du web, et les écrans générés les réutilisent.
  Tests de composants ajoutés, démo dans `apps/mobile` (« Composants resource »), vérifiée sur
  Expo web. Reste à faire : un essai sur un vrai téléphone Android et iOS.
