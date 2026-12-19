import { camelCase, humanize, titleField, typeName, type FieldSpec } from './fields';

export interface ResourceTemplateOptions {
  name: string;
  fields: FieldSpec[];
  /** Où s'ouvrent la création et l'édition. */
  mode: 'page' | 'modal' | 'drawer';
  /**
   * Icône : nom neutre (ex. shopping), compris par le web et le mobile,
   * ou composant @ant-design/icons (ex. ShoppingOutlined), web seulement.
   */
  icon: string;
  /** Resource commune au web et au mobile : importe @bncui/core au lieu de @bncui/ui. */
  shared?: boolean;
}

const tsType: Record<FieldSpec['type'], string> = {
  text: 'string',
  textarea: 'string',
  number: 'number',
  money: 'number',
  email: 'string',
  url: 'string',
  password: 'string',
  select: 'string',
  multiselect: 'string[]',
  boolean: 'boolean',
  date: 'string',
  datetime: 'string',
  relation: 'number',
  upload: 'string[]',
  image: 'string',
  tags: 'string[]',
};

const quote = (value: string) => `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

/** Nom de la relation d'un champ : `categoryId` → `category`. */
export function relationName(field: FieldSpec): string {
  return field.name.replace(/Id$/, '') || field.name;
}

function fieldType(field: FieldSpec): string {
  if (field.type === 'select') return field.options.map(quote).join(' | ');
  if (field.type === 'multiselect') return `Array<${field.options.map(quote).join(' | ')}>`;
  return tsType[field.type];
}

function fieldDefinition(field: FieldSpec): string {
  const parts = [`type: ${quote(field.type)}`];
  if (field.type === 'relation') parts.push(`relation: ${quote(relationName(field))}`);
  if (field.required) parts.push('required: true');
  if (field.sortable) parts.push('sortable: true');
  if (field.searchable) parts.push('searchable: true');
  if (field.filterable) parts.push('filterable: true');
  if (field.hidden) parts.push('listed: false');
  if (field.options.length) {
    parts.push(
      `options: [${field.options.map((value) => `{ value: ${quote(value)} }`).join(', ')}]`,
    );
  }
  if (field.type === 'select' && field.required)
    parts.push(`defaultValue: ${quote(field.options[0]!)}`);
  return `    ${field.name}: { ${parts.join(', ')} },`;
}

/** Nom de composant @ant-design/icons (sinon : nom d'icône neutre). */
export const isAntdIcon = (icon: string) =>
  /^[A-Z][A-Za-z0-9]*(Outlined|Filled|TwoTone)$/.test(icon);

/** Fichier `src/resources/<name>.tsx` (ou `.ts` pour une resource commune). */
export function resourceFile({
  name,
  fields,
  mode,
  icon,
  shared = false,
}: ResourceTemplateOptions): string {
  const antd = isAntdIcon(icon);
  const variable = camelCase(name);
  const type = typeName(name);
  const title = titleField(fields);
  const relations = fields.filter((field) => field.type === 'relation');
  const sortField = fields.find((field) => field.type === 'datetime' || field.type === 'date');

  const lines = [
    ...(antd ? [`import { ${icon} } from '@ant-design/icons';`] : []),
    `import { defineResource } from '${shared ? '@bncui/core' : '@bncui/ui'}';`,
    '',
    `export interface ${type} {`,
    '  id: number;',
    ...fields.map((field) => `  ${field.name}${field.required ? '' : '?'}: ${fieldType(field)};`),
    '}',
    '',
    `export const ${variable} = defineResource<${type}>({`,
    `  name: ${quote(name)},`,
    antd ? `  icon: <${icon} />,` : `  icon: ${quote(icon)},`,
    ...(title
      ? [`  recordTitle: (record) => record.${title.name}${title.required ? '' : " ?? ''"},`]
      : []),
    '  fields: {',
    ...fields.map(fieldDefinition),
    '  },',
  ];
  if (relations.length) {
    lines.push(
      '  relations: {',
      ...relations.map(
        (field) =>
          `    ${relationName(field)}: { type: 'belongsTo', resource: ${quote(field.target!)}, foreignKey: ${quote(field.name)} },`,
      ),
      '  },',
    );
  }
  const list = [`export: true`];
  if (sortField) list.unshift(`defaultSort: { field: ${quote(sortField.name)}, order: 'desc' }`);
  lines.push(`  list: { ${list.join(', ')} },`);
  if (mode !== 'page') {
    lines.push(`  create: { mode: ${quote(mode)} },`, `  edit: { mode: ${quote(mode)} },`);
  }
  lines.push(
    "  // Rôles autorisés par action, ex. delete: ['admin']. Sans règle : tout utilisateur connecté.",
    "  // access: { delete: ['admin'] },",
    '});',
    '',
  );
  return lines.join('\n');
}

export interface LocaleTexts {
  label: string;
  /** Libellés des champs. Défaut : le nom du champ mis en forme. */
  fields?: Record<string, string>;
  /** Libellés des valeurs de select. */
  options?: Record<string, Record<string, string>>;
}

/** Bloc de traduction ajouté dans `src/locales/<lang>.ts`. */
export function localeEntry(name: string, fields: FieldSpec[], texts: LocaleTexts): string {
  const label = texts.label;
  const key = /^[a-zA-Z_$][\w$]*$/.test(name) ? name : quote(name);
  const lines = [
    `    ${key}: {`,
    `      label: ${quote(label)},`,
    '      fields: {',
    ...fields.map(
      (field) =>
        `        ${field.name}: ${quote(texts.fields?.[field.name] ?? humanize(field.name))},`,
    ),
    '      },',
  ];
  const withOptions = fields.filter((field) => field.options.length);
  if (withOptions.length) {
    lines.push('      options: {');
    for (const field of withOptions) {
      const values = field.options.map(
        (value) =>
          `${/^[a-zA-Z_$][\w$]*$/.test(value) ? value : quote(value)}: ${quote(texts.options?.[field.name]?.[value] ?? humanize(value))}`,
      );
      lines.push(`        ${field.name}: { ${values.join(', ')} },`);
    }
    lines.push('      },');
  }
  lines.push('    },');
  return lines.join('\n');
}
