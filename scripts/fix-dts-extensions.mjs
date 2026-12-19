// Ajoute l'extension aux imports relatifs des déclarations (.d.ts) produites par tsc.
// Sans elle, un projet en « moduleResolution: node16/nodenext » (modèle Vite actuel pour
// vite.config.ts) ne suit pas ces imports et ne voit pas les types du package.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

// Dossier des déclarations, relatif au package qui lance le script : node ../../scripts/fix-dts-extensions.mjs dist
if (!process.argv[2]) throw new Error('Usage : fix-dts-extensions.mjs <dossier dist>');
const dist = resolve(process.cwd(), process.argv[2]);
const specifier = /(from\s+|import\s*\(\s*)(['"])(\.{1,2}\/[^'"]+)\2/g;

function withExtension(file, path) {
  if (/\.(js|mjs|cjs|json)$/.test(path)) return path;
  const base = join(dirname(file), path);
  if (existsSync(`${base}.d.ts`)) return `${path}.js`;
  if (existsSync(join(base, 'index.d.ts'))) return `${path}/index.js`;
  return path;
}

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const file = join(dir, entry);
    if (statSync(file).isDirectory()) walk(file);
    else if (file.endsWith('.d.ts')) {
      const content = readFileSync(file, 'utf8');
      const next = content.replace(
        specifier,
        (_, before, quote, path) => `${before}${quote}${withExtension(file, path)}${quote}`,
      );
      if (next !== content) writeFileSync(file, next);
    }
  }
}

walk(dist);
