/** Types de champs acceptés par `defineResource` (voir @bncui/ui). */
export const FIELD_TYPES = [
  'text',
  'textarea',
  'number',
  'money',
  'email',
  'url',
  'password',
  'select',
  'multiselect',
  'boolean',
  'date',
  'datetime',
  'relation',
  'upload',
  'image',
  'tags',
] as const;

export type FieldType = (typeof FIELD_TYPES)[number];

const FLAGS = ['required', 'sortable', 'searchable', 'filterable', 'hidden'] as const;
type Flag = (typeof FLAGS)[number];

export interface FieldSpec {
  name: string;
  type: FieldType;
  required: boolean;
  sortable: boolean;
  searchable: boolean;
  filterable: boolean;
  /** Absent de la liste (`listed: false`). */
  hidden: boolean;
  /** Valeurs d'un select ou multiselect. */
  options: string[];
  /** Resource liée d'une relation. */
  target?: string;
}

export class CliError extends Error {}

/**
 * Lit un champ écrit `nom:type[=valeurs][:option…]`, par exemple :
 * `name:text:required`, `status:select=draft|published`, `categoryId:relation=categories`.
 * Le type par défaut est `text`. Un `!` final vaut `:required`.
 */
export function parseField(input: string): FieldSpec {
  let raw = input.trim();
  const bang = raw.endsWith('!');
  if (bang) raw = raw.slice(0, -1);
  const [name = '', typePart = 'text', ...flags] = raw.split(':');
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
    throw new CliError(`Nom de champ invalide : « ${name} » (lettres, chiffres et _).`);
  }
  const [typeName = 'text', values] = typePart.split('=');
  if (!(FIELD_TYPES as readonly string[]).includes(typeName)) {
    throw new CliError(
      `Type inconnu pour « ${name} » : ${typeName}. Types possibles : ${FIELD_TYPES.join(', ')}.`,
    );
  }
  const type = typeName as FieldType;
  for (const flag of flags) {
    if (!(FLAGS as readonly string[]).includes(flag)) {
      throw new CliError(
        `Option inconnue pour « ${name} » : ${flag}. Options : ${FLAGS.join(', ')}.`,
      );
    }
  }
  const has = (flag: Flag) => flags.includes(flag);
  const options = type === 'select' || type === 'multiselect' ? splitValues(values) : [];
  if ((type === 'select' || type === 'multiselect') && !options.length) {
    throw new CliError(`« ${name} » : un ${type} demande ses valeurs, ex. ${name}:${type}=a|b|c.`);
  }
  const target = type === 'relation' ? values || guessTarget(name) : undefined;

  return {
    name,
    type,
    required: bang || has('required'),
    // Défauts utiles selon le type ; les options écrites s'y ajoutent.
    sortable: has('sortable') || ['number', 'money', 'date', 'datetime'].includes(type),
    searchable: has('searchable'),
    filterable:
      has('filterable') ||
      ['select', 'multiselect', 'boolean', 'relation', 'date', 'datetime', 'tags'].includes(type),
    hidden: has('hidden') || ['textarea', 'password'].includes(type),
    options,
    target,
  };
}

function splitValues(values: string | undefined): string[] {
  return (values ?? '')
    .split('|')
    .map((value) => value.trim())
    .filter(Boolean);
}

/** `categoryId` → `categories`, `authorId` → `authors`. */
function guessTarget(name: string): string {
  const base = name.replace(/Id$/, '');
  return pluralize(base);
}

export function pluralize(word: string): string {
  if (/[^aeiou]y$/.test(word)) return `${word.slice(0, -1)}ies`;
  if (/(s|x|z|ch|sh)$/.test(word)) return `${word}es`;
  return `${word}s`;
}

/** `blog-posts` → `blogPosts`. */
export function camelCase(value: string): string {
  return value.replace(/[-_\s]+(.)?/g, (_, char: string | undefined) =>
    char ? char.toUpperCase() : '',
  );
}

/** `blogPosts` → `BlogPost` (nom du type d'un enregistrement). */
export function typeName(resource: string): string {
  const camel = camelCase(resource);
  // Une seule règle s'applique : « addresses » → « address », pas « addres ».
  const singular = /ies$/.test(camel)
    ? camel.replace(/ies$/, 'y')
    : /(ch|sh|x|ss|z)es$/.test(camel)
      ? camel.replace(/es$/, '')
      : camel.replace(/s$/, '');
  return singular.charAt(0).toUpperCase() + singular.slice(1);
}

/** `publishedAt` → `Published at`, `category_id` → `Category id`. */
export function humanize(value: string): string {
  const words = value
    .replace(/Id$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Si aucun champ n'est demandé : un simple nom. */
export const DEFAULT_FIELDS = ['name:text:required:sortable:searchable'];

/** Le premier champ texte sert de titre et de recherche s'il n'y en a pas d'autre. */
export function withDefaults(fields: FieldSpec[]): FieldSpec[] {
  const names = new Set<string>();
  for (const field of fields) {
    if (names.has(field.name)) throw new CliError(`Champ en double : « ${field.name} ».`);
    names.add(field.name);
  }
  const title = titleField(fields);
  if (title && !fields.some((field) => field.searchable)) {
    return fields.map((field) =>
      field === title ? { ...field, searchable: true, sortable: true } : field,
    );
  }
  return fields;
}

export function titleField(fields: FieldSpec[]): FieldSpec | undefined {
  return fields.find((field) => field.type === 'text');
}
