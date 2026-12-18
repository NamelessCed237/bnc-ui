import { readdirSync } from 'node:fs';
import {
  camelCase,
  CliError,
  DEFAULT_FIELDS,
  humanize,
  parseField,
  withDefaults,
  type FieldSpec,
} from '../fields';
import { Changes, insertBeforeMarker, type Logger } from '../project';
import { localeEntry, resourceFile, type LocaleTexts } from '../resource-template';
import { MARKERS } from '../templates';

export interface MakeResourceOptions {
  root: string;
  name: string;
  /** Champs au format `nom:type[=valeurs][:option…]`. Vide : un champ `name`. */
  fields: string[];
  mode?: 'page' | 'modal' | 'drawer';
  icon?: string;
  /** Libellé de la resource dans la langue par défaut du projet. Défaut : le nom mis en forme. */
  label?: string;
  /** Libellés par langue (utilisé par `init` pour son exemple). */
  texts?: Partial<Record<string, LocaleTexts>>;
  logger: Logger;
  /** Changements à compléter (appel depuis `init`). */
  changes?: Changes;
}

const MODES = ['page', 'modal', 'drawer'];

/**
 * Crée `src/resources/<name>.tsx`, l'ajoute à `src/resources/index.ts`
 * et ajoute ses libellés dans chaque `src/locales/<lang>.ts` qui a le marqueur `bnc:resources`.
 */
export function makeResource(options: MakeResourceOptions): Changes {
  const { root, name, logger } = options;
  if (!/^[a-z][a-zA-Z0-9-]*$/.test(name)) {
    throw new CliError(
      `Nom de resource invalide : « ${name} ». Exemple : products, blogPosts ou blog-posts.`,
    );
  }
  const mode = options.mode ?? 'drawer';
  if (!MODES.includes(mode)) throw new CliError(`--mode : ${MODES.join(', ')}.`);
  const icon = options.icon ?? 'AppstoreOutlined';
  if (!/^[A-Z][A-Za-z0-9]*(Outlined|Filled|TwoTone)$/.test(icon)) {
    throw new CliError(`--icon : nom d'icône @ant-design/icons, ex. ShoppingOutlined.`);
  }
  const fields: FieldSpec[] = withDefaults(
    (options.fields.length ? options.fields : DEFAULT_FIELDS).map(parseField),
  );

  const changes = options.changes ?? new Changes(root, logger);
  const file = `src/resources/${name}.tsx`;
  if (changes.exists(file)) {
    throw new CliError(`${file} existe déjà : la CLI ne réécrit pas un fichier du projet.`);
  }
  changes.create(file, resourceFile({ name, fields, mode, icon }));

  register(changes, name);
  translate(changes, name, fields, options);

  for (const field of fields) {
    if (field.type === 'relation' && !changes.exists(`src/resources/${field.target}.tsx`)) {
      logger.warn(
        `« ${field.name} » est lié à la resource « ${field.target} », absente de src/resources. ` +
          `Créez-la (bnc make:resource ${field.target}) ou corrigez la cible : ${field.name}:relation=<resource>.`,
      );
    }
  }
  return changes;
}

function register(changes: Changes, name: string) {
  const index = 'src/resources/index.ts';
  const variable = camelCase(name);
  const manual = `Ajoutez-la vous-même : import { ${variable} } from './resources/${name}'; puis ${variable} dans resources (bnc.config.tsx).`;
  if (!changes.exists(index)) {
    changes.logger.warn(`${index} introuvable. ${manual}`);
    return;
  }
  const content = changes.read(index);
  const withImport = insertBeforeMarker(
    content,
    MARKERS.imports,
    `import { ${variable} } from './${name}';`,
  );
  const withEntry =
    withImport && insertBeforeMarker(withImport, `// ${MARKERS.resources}`, `  ${variable},`);
  if (!withEntry) {
    changes.logger.warn(`Marqueurs « ${MARKERS.imports} » absents de ${index}. ${manual}`);
    return;
  }
  changes.update(index, withEntry);
}

function translate(
  changes: Changes,
  name: string,
  fields: FieldSpec[],
  options: MakeResourceOptions,
) {
  const dir = 'src/locales';
  if (!changes.exists(dir)) return;
  const main = defaultLocale(changes);
  for (const file of readdirSync(changes.path(dir))) {
    const match = /^([a-zA-Z-]+)\.ts$/.exec(file);
    if (!match) continue;
    const lang = match[1]!;
    const path = `${dir}/${file}`;
    // --label est écrit dans la langue de l'option (celle par défaut du projet) ; les autres
    // reçoivent le nom mis en forme, à traduire ensuite.
    const label = options.label && (!main || main === lang) ? options.label : humanize(name);
    const texts = options.texts?.[lang] ?? { label };
    const next = insertBeforeMarker(
      changes.read(path),
      `// ${MARKERS.resources}`,
      localeEntry(name, fields, texts),
    );
    if (next) changes.update(path, next);
  }
}

/** `defaultLocale` lu dans src/bnc.config.tsx, s'il y est écrit simplement. */
function defaultLocale(changes: Changes): string | undefined {
  const config = ['src/bnc.config.tsx', 'src/bnc.config.ts'].find((file) => changes.exists(file));
  if (!config) return undefined;
  return /defaultLocale:\s*['"]([a-zA-Z-]+)['"]/.exec(changes.read(config))?.[1];
}
