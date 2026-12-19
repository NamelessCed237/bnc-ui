# Changesets

Chaque changement visible par les projets qui utilisent un package `@bnc/*` s'accompagne d'un fichier ici :

```bash
pnpm changeset
```

Choisir le niveau (patch, minor, major) et décrire le changement pour le CHANGELOG.
`@bnc/core`, `@bnc/ui`, `@bnc/native` et `@bnc/cli` sortent toujours ensemble, à la même version : `bnc init` installe les packages de la version qui correspond à la CLI.

La publication est faite par le workflow `release.yml` : voir le README à la racine.
