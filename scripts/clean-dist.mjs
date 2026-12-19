// Vide dist avant un build : tsup garde clean: false (le mode watch ne doit pas effacer les .d.ts),
// et sans ce nettoyage d'anciens fichiers resteraient dans les paquets publiés.
import { rmSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
