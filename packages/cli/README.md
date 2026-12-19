# @bncui/cli

CLI de bnc-ui : crée un dashboard web prêt à lancer, avec ou sans app mobile, et génère des resources.

## Créer un projet

Dans un dossier vide :

```bash
npx @bncui/cli init mon-dashboard
cd mon-dashboard
npm run dev
```

Ou dans un projet créé par `npm create vite@latest -- --template react-ts` :

```bash
npx @bncui/cli init
npm run dev
```

`init` :

- ajoute les dépendances manquantes à `package.json`, sans changer une version déjà présente ;
- ajoute le plugin `bnc()` à `vite.config.ts` (thème posé avant le premier rendu, sans flash) ;
- crée `src/bnc.config.tsx`, `src/theme.ts`, `src/resources/`, `src/locales/fr.ts` et `en.ts`, `src/data/seed.ts` ;
- remplace `src/main.tsx` seulement s'il est encore celui du modèle Vite ;
- crée une resource d'exemple « contacts » avec quelques données ;
- installe les dépendances avec le gestionnaire qui l'a lancé (npm, pnpm, yarn ou bun).

## Web et mobile : `--mobile`

```bash
npx @bncui/cli init mon-app --mobile
cd mon-app
npm run dev      # dashboard web
npm run mobile   # app Expo (Expo Go, émulateur, ou « w » pour le navigateur)
```

Le même dossier contient le dashboard Vite et une app Expo Router. Ils partagent :

| Fichier                      | Contenu                                                      |
| ---------------------------- | ------------------------------------------------------------ |
| `src/resources/*.ts`         | resources, importées de `@bncui/core`, icônes par nom        |
| `src/locales/fr.ts`, `en.ts` | traductions                                                  |
| `src/shared.ts`              | `sharedConfig` : nom de l'app, resources, langues            |
| `src/data/seed.ts`           | données de départ                                            |
| `src/theme.ts`               | couleur principale et mode (le mobile en reprend une partie) |

Et chacun garde sa configuration :

| Plateforme | Fichiers                                                                                    |
| ---------- | ------------------------------------------------------------------------------------------- |
| web        | `index.html`, `vite.config.ts`, `src/main.tsx`, `src/bnc.config.tsx`                        |
| mobile     | `app.json`, `app/` (écrans Expo Router fournis par `@bncui/native`), `src/native.config.ts` |

En plus, `--mobile` ajoute les dépendances Expo (SDK 58, React 19.3.0 pour les deux apps), `"main": "expo-router/entry"` et les scripts `mobile`, `android`, `ios` et `mobile:web` au `package.json`, un `tsconfig.json` commun et les dossiers générés par Expo au `.gitignore`.

Un fichier importé par `src/shared.ts` ne doit dépendre ni d'Ant Design ni de React Native. Une colonne au rendu particulier ou une page écrite à la main reste dans la configuration de sa plateforme.

Lancé sur un projet web déjà initialisé, `--mobile` ajoute l'app Expo sans toucher aux fichiers existants, et liste ce qui reste à faire : partir de `sharedConfig` dans `bnc.config.tsx`, et importer les resources de `@bncui/core` avec une icône par nom.

## Données

Les données sont gardées dans le navigateur (`memoryDataProvider`) pour démarrer sans backend. Pour brancher une API REST, voir le commentaire dans `src/bnc.config.tsx`.

| Option                | Rôle                                                       |
| --------------------- | ---------------------------------------------------------- |
| `--name <nom>`        | nom affiché de l'application (défaut : le dossier)         |
| `--locale <fr\|en>`   | langue par défaut (défaut : fr)                            |
| `--mobile`            | ajoute une app mobile Expo (voir plus bas)                 |
| `--no-example`        | sans la resource « contacts »                              |
| `--no-install`        | sans installer les dépendances                             |
| `--ui-version <spec>` | version des packages `@bncui/*` (défaut : celle de la CLI) |

## Générer une resource

```bash
npx bnc make:resource products name:text:required price:money 'status:select=draft|published' categoryId:relation=categories --icon ShoppingOutlined --label Produits
```

La commande crée `src/resources/products.tsx` (`.ts` importé de `@bncui/core` dans un projet avec mobile ; type TypeScript et `defineResource`), l'ajoute à `src/resources/index.ts` et ajoute ses libellés dans chaque `src/locales/<langue>.ts`.

Un champ s'écrit `nom:type[=valeurs][:option…]` :

| Exemple                          | Résultat                                          |
| -------------------------------- | ------------------------------------------------- |
| `title` ou `title:text`          | texte                                             |
| `title!`                         | texte obligatoire (`!` final = `:required`)       |
| `price:money:required`           | montant obligatoire, triable                      |
| `status:select=draft\|published` | liste de valeurs, filtrable                       |
| `categoryId:relation`            | lien vers `categories` (déduit du nom), filtrable |
| `authorId:relation=users`        | lien vers une resource nommée                     |
| `notes:textarea`                 | texte long, absent de la liste                    |

Types : `text`, `textarea`, `number`, `money`, `email`, `url`, `password`, `select`, `multiselect`, `boolean`, `date`, `datetime`, `relation`, `upload`, `image`, `tags`.

Options : `required`, `sortable`, `searchable`, `filterable`, `hidden` (absent de la liste). Les nombres, montants et dates sont triables, et les listes, booléens, relations et dates filtrables, sans option à écrire.

| Option                         | Rôle                                                                                                                                                                |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--mode <page\|modal\|drawer>` | où s'ouvrent création et édition (défaut : drawer)                                                                                                                  |
| `--icon <icône>`               | nom neutre, ex. `shopping` ([Material Design Icons](https://pictogrammers.com/library/mdi/)) ; ou composant `@ant-design/icons` (`ShoppingOutlined`), web seulement |
| `--label <texte>`              | libellé dans la langue par défaut du projet                                                                                                                         |
| `--cwd <dossier>`              | dossier du projet                                                                                                                                                   |

## Ce que la CLI ne fait jamais

Elle ne réécrit pas un fichier du projet. Un fichier existant est laissé tel quel et signalé ; `make:resource` refuse de remplacer une resource. Pour l'enregistrement et les traductions, elle insère ses lignes au-dessus des marqueurs `bnc:imports` et `bnc:resources`. Sans marqueur, elle explique quoi ajouter à la main.
