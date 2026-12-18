import { mkdirSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { CliError } from '../fields';
import {
  addDependencies,
  Changes,
  cliVersion,
  detectPackageManager,
  install,
  relativeDir,
  runScript,
  type Logger,
  type PackageJson,
} from '../project';
import {
  configFile,
  dependencies,
  devDependencies,
  example,
  indexHtml,
  localeFile,
  mainFile,
  packageJson,
  resourcesIndex,
  seedFile,
  themeFile,
  tsconfig,
  viteConfig,
  vitePluginImports,
} from '../templates';
import { makeResource } from './make-resource';

export interface InitOptions {
  /** Dossier du projet (créé s'il n'existe pas). */
  root: string;
  /** Nom affiché de l'application. Défaut : le nom du dossier. */
  name?: string;
  /** Langue par défaut. */
  locale?: 'fr' | 'en';
  /** Resource d'exemple « contacts » avec quelques données. Défaut : true. */
  example?: boolean;
  /** Lance l'installation des dépendances. Défaut : true. */
  install?: boolean;
  /** Version de @bnc/ui à installer. Défaut : celle de la CLI. */
  uiVersion?: string;
  /** Version de @bnc/cli à installer. Défaut : celle-ci. */
  cliVersion?: string;
  logger: Logger;
}

const VITE_CONFIGS = ['vite.config.ts', 'vite.config.mts', 'vite.config.js', 'vite.config.mjs'];

/**
 * Prépare un projet Vite + React pour @bnc/ui : dossier vide, ou projet créé par `npm create vite`.
 * Ne remplace aucun fichier du projet, sauf `src/main.tsx` quand c'est encore celui du modèle Vite.
 */
export function init(options: InitOptions): Changes {
  const root = resolve(options.root);
  const { logger } = options;
  mkdirSync(root, { recursive: true });
  const changes = new Changes(root, logger);
  const folder = basename(root);
  const appName = options.name ?? humanizeFolder(folder);
  const locale = options.locale ?? 'fr';
  if (locale !== 'fr' && locale !== 'en') throw new CliError('--locale : fr ou en.');
  const version = cliVersion();

  // package.json : créé, ou complété sans changer les versions déjà choisies.
  if (!changes.exists('package.json'))
    changes.create('package.json', packageJson(packageName(folder)));
  const pkg = JSON.parse(changes.read('package.json')) as PackageJson;
  const added = addDependencies(
    pkg,
    dependencies(options.uiVersion ?? `^${version}`),
    devDependencies(options.cliVersion ?? `^${version}`),
  );
  if (added.length) changes.update('package.json', `${JSON.stringify(pkg, null, 2)}\n`);

  changes.create('index.html', indexHtml(appName, locale));
  if (!['tsconfig.json', 'tsconfig.app.json'].some((file) => changes.exists(file))) {
    changes.create('tsconfig.json', tsconfig);
  }
  setupVite(changes);

  changes.create('src/theme.ts', themeFile);
  changes.create('src/bnc.config.tsx', configFile(appName, locale, `${packageName(folder)}-data`));
  changes.create('src/resources/index.ts', resourcesIndex);
  changes.create('src/locales/fr.ts', localeFile('fr'));
  changes.create('src/locales/en.ts', localeFile('en'));
  setupMain(changes);

  const withExample =
    options.example !== false && !changes.exists(`src/resources/${example.name}.tsx`);
  changes.create('src/data/seed.ts', seedFile(withExample ? { [example.name]: example.rows } : {}));
  if (withExample && changes.created.includes('src/resources/index.ts')) {
    makeResource({
      root,
      name: example.name,
      fields: example.fields,
      icon: example.icon,
      texts: example.texts,
      logger,
      changes,
    });
  }

  changes.summary();
  const manager = detectPackageManager(root);
  if (options.install !== false) {
    logger.info(`\nInstallation des dépendances (${manager} install)…`);
    install(manager, root);
  }
  const steps = [
    root === resolve(process.cwd()) ? null : `cd ${relativeDir(process.cwd(), root)}`,
    options.install === false ? `${manager} install` : null,
    runScript(manager, 'dev'),
  ].filter(Boolean);
  logger.info(
    `\nPrêt. Pour lancer le dashboard :\n${steps.map((step) => `  ${step}`).join('\n')}\n\n` +
      `Ajouter une resource :\n  ${manager === 'npm' ? 'npx' : manager} bnc make:resource products name:text:required price:money\n`,
  );
  return changes;
}

function setupVite(changes: Changes) {
  const existing = VITE_CONFIGS.find((file) => changes.exists(file));
  if (!existing) {
    changes.create('vite.config.ts', viteConfig);
    return;
  }
  const content = changes.read(existing);
  if (content.includes('@bnc/ui/vite')) {
    changes.skipped.push(existing);
    return;
  }
  // Modèle Vite habituel : `plugins: [react()]`. On ajoute bnc({ theme }) en tête de liste.
  const plugins = /plugins:\s*\[/.exec(content);
  if (!plugins) {
    changes.logger.warn(
      `${existing} : liste plugins introuvable. Ajoutez bnc({ theme }) de '@bnc/ui/vite' à vos plugins.`,
    );
    return;
  }
  const lines = content.split('\n');
  const lastImport = lines.reduce(
    (last, line, index) => (/^import\s/.test(line) ? index : last),
    -1,
  );
  lines.splice(lastImport + 1, 0, ...vitePluginImports);
  const patched = lines
    .join('\n')
    .replace(/plugins:\s*\[/, (match) => `${match}bnc({ theme }), `)
    .replace('bnc({ theme }), ]', 'bnc({ theme })]');
  changes.update(existing, patched);
}

function setupMain(changes: Changes) {
  const file = 'src/main.tsx';
  if (!changes.exists(file)) {
    changes.create(file, mainFile);
    return;
  }
  const content = changes.read(file);
  if (content.includes('BncApp')) {
    changes.skipped.push(file);
    return;
  }
  // main.tsx du modèle Vite (rend <App /> et importe index.css) : il ne contient rien du projet.
  if (/from ['"]\.\/App(\.tsx)?['"]/.test(content) && content.includes('createRoot')) {
    changes.replace(file, mainFile);
    changes.logger.info(
      'src/main.tsx du modèle Vite remplacé : il rend maintenant <BncApp />. App.tsx et les CSS du modèle ne servent plus.',
    );
    return;
  }
  changes.logger.warn(
    `${file} a été modifié : il n'est pas remplacé. Rendez <BncApp config={config} /> (config : import de './bnc.config').`,
  );
}

function packageName(folder: string): string {
  return (
    folder
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'bnc-app'
  );
}

function humanizeFolder(folder: string): string {
  const words = folder.replace(/[-_]+/g, ' ').trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : 'Dashboard';
}
