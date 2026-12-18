# Changesets

Chaque changement visible par les projets qui utilisent `@bnc/ui` ou `@bnc/cli` s'accompagne d'un fichier ici :

```bash
pnpm changeset
```

Choisir le niveau (patch, minor, major) et décrire le changement pour le CHANGELOG.
`@bnc/ui` et `@bnc/cli` sortent toujours ensemble, à la même version : `bnc init` installe la version de `@bnc/ui` qui correspond à la CLI.

La publication est faite par le workflow `release.yml` : voir le README à la racine.
