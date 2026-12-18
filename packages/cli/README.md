# @bnc/cli

CLI de [`@bnc/ui`](../ui/README.md) : crée un dashboard prêt à lancer et génère des resources.

## Créer un projet

Dans un dossier vide :

```bash
npx @bnc/cli init mon-dashboard
cd mon-dashboard
npm run dev
```

Ou dans un projet créé par `npm create vite@latest -- --template react-ts` :

```bash
npx @bnc/cli init
npm run dev
```

`init` :

- ajoute les dépendances manquantes à `package.json`, sans changer une version déjà présente ;
- ajoute le plugin `bnc()` à `vite.config.ts` (thème posé avant le premier rendu, sans flash) ;
- crée `src/bnc.config.tsx`, `src/theme.ts`, `src/resources/`, `src/locales/fr.ts` et `en.ts`, `src/data/seed.ts` ;
- remplace `src/main.tsx` seulement s'il est encore celui du modèle Vite ;
- crée une resource d'exemple « contacts » avec quelques données ;
- installe les dépendances avec le gestionnaire qui l'a lancé (npm, pnpm, yarn ou bun).

Les données sont gardées dans le navigateur (`memoryDataProvider`) pour démarrer sans backend. Pour brancher une API REST, voir le commentaire dans `src/bnc.config.tsx`.

| Option                | Rôle                                               |
| --------------------- | -------------------------------------------------- |
| `--name <nom>`        | nom affiché de l'application (défaut : le dossier) |
| `--locale <fr\|en>`   | langue par défaut (défaut : fr)                    |
| `--no-example`        | sans la resource « contacts »                      |
| `--no-install`        | sans installer les dépendances                     |
| `--ui-version <spec>` | version de `@bnc/ui` (défaut : celle de la CLI)    |

## Générer une resource

```bash
npx bnc make:resource products name:text:required price:money 'status:select=draft|published' categoryId:relation=categories --icon ShoppingOutlined --label Produits
```

La commande crée `src/resources/products.tsx` (type TypeScript et `defineResource`), l'ajoute à `src/resources/index.ts` et ajoute ses libellés dans chaque `src/locales/<langue>.ts`.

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

| Option                         | Rôle                                                  |
| ------------------------------ | ----------------------------------------------------- |
| `--mode <page\|modal\|drawer>` | où s'ouvrent création et édition (défaut : drawer)    |
| `--icon <Icône>`               | icône `@ant-design/icons` (défaut : AppstoreOutlined) |
| `--label <texte>`              | libellé dans la langue par défaut du projet           |
| `--cwd <dossier>`              | dossier du projet                                     |

## Ce que la CLI ne fait jamais

Elle ne réécrit pas un fichier du projet. Un fichier existant est laissé tel quel et signalé ; `make:resource` refuse de remplacer une resource. Pour l'enregistrement et les traductions, elle insère ses lignes au-dessus des marqueurs `bnc:imports` et `bnc:resources`. Sans marqueur, elle explique quoi ajouter à la main.
