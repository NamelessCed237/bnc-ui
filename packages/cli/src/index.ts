import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { init } from './commands/init';
import { makeResource } from './commands/make-resource';
import { CliError, FIELD_TYPES } from './fields';
import { cliVersion, consoleLogger, type Logger } from './project';

const HELP = `bnc — CLI de @bncui/ui

Usage
  bnc init [dossier] [options]
  bnc make:resource <nom> [champ…] [options]

init : prépare un projet Vite + React (dossier vide ou créé par « npm create vite »),
  et avec --mobile une app Expo (iOS, Android) dans le même dossier.
  --name <nom>          nom affiché de l'application (défaut : nom du dossier)
  --locale <fr|en>      langue par défaut (défaut : fr)
  --mobile              ajoute une app mobile Expo qui lit les mêmes resources
  --no-example          sans la resource d'exemple « contacts »
  --no-install          sans installer les dépendances
  --ui-version <spec>   version de @bncui/ui, @bncui/core et @bncui/native (défaut : celle de la CLI)
  --cli-version <spec>  version de @bncui/cli à installer (défaut : celle de la CLI)

make:resource : crée src/resources/<nom>.tsx (.ts avec le mobile), l'enregistre et ajoute ses traductions.
  champ                 nom:type[=valeurs][:option…], ex.
                          name:text:required   price:money   status:select=draft|published
                          categoryId:relation=categories   tags:tags   publishedAt:datetime
                        options : required (ou « ! » final), sortable, searchable, filterable, hidden
                        types : ${FIELD_TYPES.join(', ')}
  --mode <page|modal|drawer>  ouverture des formulaires (défaut : drawer)
  --icon <icône>        nom neutre (ex. shopping), ou composant @ant-design/icons pour un projet
                        web seulement (défaut : apps ou AppstoreOutlined)
  --label <texte>       libellé de la resource dans les traductions

Options communes
  --cwd <dossier>       dossier du projet (défaut : dossier courant)
  -h, --help            cette aide
  -v, --version         version
`;

export function run(argv: string[], logger: Logger = consoleLogger): number {
  try {
    const { values, positionals } = parseArgs({
      args: argv,
      allowPositionals: true,
      allowNegative: true,
      options: {
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
        cwd: { type: 'string' },
        name: { type: 'string' },
        locale: { type: 'string' },
        mobile: { type: 'boolean', default: false },
        example: { type: 'boolean', default: true },
        install: { type: 'boolean', default: true },
        'ui-version': { type: 'string' },
        'cli-version': { type: 'string' },
        mode: { type: 'string' },
        icon: { type: 'string' },
        label: { type: 'string' },
      },
    });
    const [command, ...rest] = positionals;
    if (values.version) {
      logger.info(cliVersion());
      return 0;
    }
    if (values.help || !command) {
      logger.info(HELP);
      return 0;
    }
    const cwd = values.cwd ?? process.cwd();

    switch (command) {
      case 'init':
        if (rest.length > 1) throw new CliError('init accepte un seul dossier.');
        init({
          root: resolve(cwd, rest[0] ?? '.'),
          name: values.name,
          locale: values.locale as 'fr' | 'en' | undefined,
          mobile: values.mobile,
          example: values.example,
          install: values.install,
          uiVersion: values['ui-version'],
          cliVersion: values['cli-version'],
          logger,
        });
        return 0;
      case 'make:resource': {
        const [name, ...fields] = rest;
        if (!name) throw new CliError('Nom manquant : bnc make:resource <nom> [champ…].');
        makeResource({
          root: cwd,
          name,
          fields,
          mode: values.mode as 'page' | 'modal' | 'drawer' | undefined,
          icon: values.icon,
          label: values.label,
          logger,
        }).summary();
        return 0;
      }
      default:
        throw new CliError(`Commande inconnue : ${command}. Voir bnc --help.`);
    }
  } catch (error) {
    if (
      error instanceof CliError ||
      (error as { code?: string }).code?.startsWith('ERR_PARSE_ARGS')
    ) {
      logger.warn((error as Error).message);
      return 1;
    }
    throw error;
  }
}

// Lancé comme binaire (node_modules/.bin/bnc est un lien vers ce fichier), pas importé par les tests.
function isMain(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return realpathSync(entry) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMain()) process.exitCode = run(process.argv.slice(2));
