import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';
import { CliError } from './fields';

export interface Logger {
  info: (message: string) => void;
  warn: (message: string) => void;
}

export const consoleLogger: Logger = {
  info: (message) => console.log(message),
  warn: (message) => console.warn(`⚠ ${message}`),
};

/** Version de la CLI : les 4 packages @bncui/* sont publiés ensemble, à la même version. */
export function cliVersion(): string {
  const require = createRequire(import.meta.url);
  return (require('../package.json') as { version: string }).version;
}

/** Fichiers créés, ignorés ou modifiés pendant une commande, pour le résumé final. */
export class Changes {
  created: string[] = [];
  updated: string[] = [];
  skipped: string[] = [];

  constructor(
    readonly root: string,
    readonly logger: Logger,
  ) {}

  path(file: string): string {
    return join(this.root, file);
  }

  exists(file: string): boolean {
    return existsSync(this.path(file));
  }

  read(file: string): string {
    return readFileSync(this.path(file), 'utf8');
  }

  /** Crée le fichier s'il n'existe pas. Un fichier existant appartient au projet : jamais écrasé. */
  create(file: string, content: string): boolean {
    if (this.exists(file)) {
      this.skipped.push(file);
      return false;
    }
    this.write(file, content);
    this.created.push(file);
    return true;
  }

  /** Remplace un fichier que l'on sait sans modification du projet (ex. modèle Vite d'origine). */
  replace(file: string, content: string) {
    this.write(file, content);
    this.updated.push(file);
  }

  update(file: string, content: string) {
    if (this.read(file) === content) return;
    this.write(file, content);
    // Un fichier créé par cette commande reste seulement dans « Créés ».
    if (!this.created.includes(file) && !this.updated.includes(file)) this.updated.push(file);
  }

  private write(file: string, content: string) {
    const target = this.path(file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }

  summary() {
    const show = (label: string, files: string[]) => {
      if (files.length)
        this.logger.info(`${label}\n${files.map((file) => `  ${file}`).join('\n')}`);
    };
    show('Créés :', this.created);
    show('Modifiés :', this.updated);
    show('Déjà présents, laissés tels quels :', this.skipped);
  }
}

/**
 * Insère `block` juste avant la ligne qui contient `marker`.
 * Renvoie null si le marqueur est absent (fichier réécrit à la main).
 */
export function insertBeforeMarker(content: string, marker: string, block: string): string | null {
  const lines = content.split('\n');
  const index = lines.findIndex((line) => line.includes(marker));
  if (index === -1) return null;
  lines.splice(index, 0, ...block.split('\n'));
  return lines.join('\n');
}

export type PackageManager = 'pnpm' | 'npm' | 'yarn' | 'bun';

/** Gestionnaire qui a lancé la CLI (`pnpm dlx`, `npx`…), sinon celui du lockfile, sinon npm. */
export function detectPackageManager(root: string): PackageManager {
  const agent = process.env.npm_config_user_agent ?? '';
  for (const manager of ['pnpm', 'yarn', 'bun', 'npm'] as const) {
    if (agent.startsWith(manager)) return manager;
  }
  if (existsSync(join(root, 'pnpm-lock.yaml'))) return 'pnpm';
  if (existsSync(join(root, 'yarn.lock'))) return 'yarn';
  if (existsSync(join(root, 'bun.lockb')) || existsSync(join(root, 'bun.lock'))) return 'bun';
  return 'npm';
}

export function runScript(manager: PackageManager, script: string): string {
  return manager === 'npm' ? `npm run ${script}` : `${manager} ${script}`;
}

export function install(manager: PackageManager, root: string) {
  // Sous Windows, pnpm/npm sont des scripts .cmd : il faut passer par le shell, avec une commande
  // en une seule chaîne (fixe, sans saisie de l'utilisateur).
  const result =
    process.platform === 'win32'
      ? spawnSync(`${manager} install`, { cwd: root, stdio: 'inherit', shell: true })
      : spawnSync(manager, ['install'], { cwd: root, stdio: 'inherit' });
  if (result.status !== 0) {
    throw new CliError(`« ${manager} install » a échoué. Relancez-le dans ${root}.`);
  }
}

export interface PackageJson {
  name?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  scripts?: Record<string, string>;
  [key: string]: unknown;
}

/** Ajoute les dépendances manquantes, sans changer une version déjà choisie par le projet. */
export function addDependencies(
  pkg: PackageJson,
  dependencies: Record<string, string>,
  devDependencies: Record<string, string>,
): string[] {
  const added: string[] = [];
  const merge = (key: 'dependencies' | 'devDependencies', wanted: Record<string, string>) => {
    const current = (pkg[key] ??= {});
    for (const [name, version] of Object.entries(wanted)) {
      if (pkg.dependencies?.[name] || pkg.devDependencies?.[name]) continue;
      current[name] = version;
      added.push(name);
    }
    pkg[key] = Object.fromEntries(Object.entries(current).sort(([a], [b]) => a.localeCompare(b)));
  };
  merge('dependencies', dependencies);
  merge('devDependencies', devDependencies);
  return added;
}

export function relativeDir(from: string, to: string): string {
  return relative(from, to) || '.';
}
