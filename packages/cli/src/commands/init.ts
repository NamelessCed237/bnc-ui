import { mkdirSync, readdirSync } from 'node:fs';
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
import {
  appJson,
  mobileDependencies,
  mobileGitignore,
  mobileRoutes,
  mobileScripts,
  mobileTsconfig,
  nativeConfigFile,
  REACT_VERSION,
  sharedFile,
  webConfigFile,
} from '../templates-mobile';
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
  /** Ajoute une app mobile Expo qui lit les mêmes resources que le web. */
  mobile?: boolean;
  /** Version de @bncui/ui (et de @bncui/core, @bncui/native) à installer. Défaut : celle de la CLI. */
  uiVersion?: string;
  /** Version de @bncui/cli à installer. Défaut : celle-ci. */
  cliVersion?: string;
  logger: Logger;
}

const VITE_CONFIGS = ['vite.config.ts', 'vite.config.mts', 'vite.config.js', 'vite.config.mjs'];

/**
 * Prépare un projet Vite + React pour @bncui/ui : dossier vide, ou projet créé par `npm create vite`.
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
  const mobile = options.mobile === true;
  const bncVersion = options.uiVersion ?? `^${version}`;
  const from = mobile ? '@bncui/core' : '@bncui/ui';

  // package.json : créé, ou complété sans changer les versions déjà choisies.
  if (!changes.exists('package.json'))
    changes.create('package.json', packageJson(packageName(folder)));
  const pkg = JSON.parse(changes.read('package.json')) as PackageJson;
  const added = addDependencies(
    pkg,
    { ...dependencies(bncVersion), ...(mobile ? mobileDependencies(bncVersion) : {}) },
    devDependencies(options.cliVersion ?? `^${version}`),
  );
  if (mobile) setupMobilePackage(pkg, changes);
  if (added.length || mobile) changes.update('package.json', `${JSON.stringify(pkg, null, 2)}\n`);

  changes.create('index.html', indexHtml(appName, locale));
  if (!['tsconfig.json', 'tsconfig.app.json'].some((file) => changes.exists(file))) {
    changes.create('tsconfig.json', mobile ? mobileTsconfig : tsconfig);
  }
  setupVite(changes);

  changes.create('src/theme.ts', themeFile);
  const storageKey = `${packageName(folder)}-data`;
  if (mobile) {
    changes.create('src/shared.ts', sharedFile(appName, locale));
    changes.create('src/bnc.config.tsx', webConfigFile(storageKey));
    changes.create('src/native.config.ts', nativeConfigFile);
    changes.create('app.json', appJson(appName, packageName(folder)));
    for (const [file, content] of Object.entries(mobileRoutes)) changes.create(file, content);
    setupGitignore(changes);
  } else {
    changes.create('src/bnc.config.tsx', configFile(appName, locale, storageKey));
  }
  changes.create('src/resources/index.ts', resourcesIndex(from));
  changes.create('src/locales/fr.ts', localeFile('fr', from));
  changes.create('src/locales/en.ts', localeFile('en', from));
  if (mobile) warnWebOnly(changes);
  setupMain(changes);

  const withExample =
    options.example !== false &&
    !['.ts', '.tsx'].some((ext) => changes.exists(`src/resources/${example.name}${ext}`));
  changes.create('src/data/seed.ts', seedFile(withExample ? { [example.name]: example.rows } : {}));
  if (withExample && changes.created.includes('src/resources/index.ts')) {
    makeResource({
      root,
      name: example.name,
      fields: example.fields,
      icon: mobile ? example.sharedIcon : example.icon,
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
  const mobileHelp = mobile
    ? `\nPour lancer l'app mobile (Expo Go, émulateur ou navigateur) :\n  ${runScript(manager, 'mobile')}\n`
    : '';
  logger.info(
    `\nPrêt. Pour lancer le dashboard :\n${steps.map((step) => `  ${step}`).join('\n')}\n${mobileHelp}\n` +
      `Ajouter une resource :\n  ${manager === 'npm' ? 'npx' : manager} bnc make:resource products name:text:required price:money\n`,
  );
  return changes;
}

/** Point d'entrée Expo Router et scripts mobiles, sans remplacer ceux du projet. */
function setupMobilePackage(pkg: PackageJson, changes: Changes) {
  if (pkg.main && pkg.main !== 'expo-router/entry') {
    changes.logger.warn(
      `package.json : « main » vaut déjà ${String(pkg.main)}. Expo attend « expo-router/entry ».`,
    );
  } else {
    pkg.main = 'expo-router/entry';
  }
  for (const name of ['react', 'react-dom']) {
    const current = pkg.dependencies?.[name];
    if (current && current !== REACT_VERSION) {
      changes.logger.warn(
        `package.json : ${name} ${current}. Expo SDK 58 demande ${REACT_VERSION} : mettez la même version pour le web et le mobile.`,
      );
    }
  }
  const scripts = (pkg.scripts ??= {});
  for (const [name, command] of Object.entries(mobileScripts)) scripts[name] ??= command;
}

function setupGitignore(changes: Changes) {
  const file = '.gitignore';
  if (!changes.exists(file)) {
    changes.create(file, ['node_modules', 'dist', ...mobileGitignore, ''].join('\n'));
    return;
  }
  const content = changes.read(file);
  const present = new Set(content.split(/\r?\n/).map((line) => line.trim()));
  const missing = mobileGitignore.filter((line) => !present.has(line));
  if (missing.length) {
    changes.update(file, `${content.replace(/\s*$/, '')}\n\n# Expo\n${missing.join('\n')}\n`);
  }
}

/**
 * Projet web déjà initialisé : ses fichiers sont gardés, mais le mobile ne peut pas importer
 * Ant Design. On signale ce qui reste à faire à la main.
 */
function warnWebOnly(changes: Changes) {
  if (
    changes.skipped.includes('src/bnc.config.tsx') &&
    !changes.read('src/bnc.config.tsx').includes('./shared')
  ) {
    changes.logger.warn(
      'src/bnc.config.tsx existait déjà : il est gardé. Pour que le web et le mobile lisent les mêmes resources, partez de sharedConfig (src/shared.ts) : defineConfig({ ...sharedConfig, theme, router, dataProvider }).',
    );
  }
  const dir = 'src/resources';
  if (!changes.exists(dir)) return;
  const webOnly = readdirSync(changes.path(dir)).filter((file) => {
    if (!/\.tsx?$/.test(file)) return false;
    const content = changes.read(`${dir}/${file}`);
    return content.includes('@ant-design/icons') || /from ['"]@bncui\/ui['"]/.test(content);
  });
  if (webOnly.length) {
    changes.logger.warn(
      `Resources réservées au web (Ant Design ou @bncui/ui) : ${webOnly.join(', ')}. Pour le mobile, importez defineResource de '@bncui/core' et remplacez l'icône par un nom (ex. icon: 'shopping').`,
    );
  }
}

function setupVite(changes: Changes) {
  const existing = VITE_CONFIGS.find((file) => changes.exists(file));
  if (!existing) {
    changes.create('vite.config.ts', viteConfig);
    return;
  }
  const content = changes.read(existing);
  if (content.includes('@bncui/ui/vite')) {
    changes.skipped.push(existing);
    return;
  }
  // Modèle Vite habituel : `plugins: [react()]`. On ajoute bnc({ theme }) en tête de liste.
  const plugins = /plugins:\s*\[/.exec(content);
  if (!plugins) {
    changes.logger.warn(
      `${existing} : liste plugins introuvable. Ajoutez bnc({ theme }) de '@bncui/ui/vite' à vos plugins.`,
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
