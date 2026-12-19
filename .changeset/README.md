# Changesets

Chaque changement visible par les projets qui utilisent un package `@bncui/*` s'accompagne d'un fichier ici :

```bash
pnpm changeset
```

Choisir le niveau (patch, minor, major) et décrire le changement pour le CHANGELOG.
`@bncui/core`, `@bncui/ui`, `@bncui/native` et `@bncui/cli` sortent toujours ensemble, à la même version : `bnc init` installe les packages de la version qui correspond à la CLI.

La publication est faite par le workflow `release.yml` : voir le README à la racine.
