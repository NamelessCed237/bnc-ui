import type { ComponentType, ReactNode } from 'react';
import type { I18nText } from '../text';

export type Id = string | number;
// `object` plutôt qu’un index de signature : une `interface Product { … }` est acceptée telle quelle.
export type BaseRecord = object;

/** Actions standard d'une resource. Les actions personnalisées ajoutent leurs propres clés. */
export type ResourceAction = 'list' | 'show' | 'create' | 'edit' | 'delete' | 'export';

/** Contexte passé aux règles d'accès sous forme de fonction. */
export interface AccessContext<T = BaseRecord> {
  roles: string[];
  record?: T;
}

/** Rôles autorisés, ou fonction de décision. Absent : autorisé à tout utilisateur connecté. */
export type AccessRule<T = BaseRecord> = string[] | ((context: AccessContext<T>) => boolean);

export type AccessConfig<T = BaseRecord> = Partial<
  Record<ResourceAction | (string & {}), AccessRule<T>>
>;

export interface ResourceMenuOptions {
  /** Position dans le menu (croissante). Défaut : ordre de déclaration. */
  order?: number;
  /** Groupe du menu. Son libellé vient de la clé `menuGroups.<group>`. */
  group?: string;
  /** Nom d'une autre resource sous laquelle s'imbriquer. */
  parent?: string;
  /** Route existante mais absente du menu. */
  hidden?: boolean;
}

/** Type de champ. Les composants correspondants arrivent avec le FormBuilder (phase 3). */
export type FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'money'
  | 'email'
  | 'url'
  | 'password'
  | 'select'
  | 'multiselect'
  | 'boolean'
  | 'date'
  | 'datetime'
  | 'relation'
  | 'upload'
  | 'image'
  | 'tags'
  | 'custom';

export interface FieldOption {
  value: string | number | boolean;
  label?: I18nText;
}

export interface FieldConfig<T = BaseRecord, V = unknown> {
  type: FieldType;
  label?: I18nText;
  required?: boolean;
  options?: Array<FieldOption | string | number> | (() => Promise<FieldOption[]>);
  relation?: string;
  visibleWhen?: (values: Partial<T>) => boolean;
  sortable?: boolean;
  filterable?: boolean | 'select' | 'range' | 'date-range';
  searchable?: boolean;
  render?: (value: V, record: T) => ReactNode;
}

export type FieldMap<T> = { [K in keyof T]?: FieldConfig<T, T[K]> };

export interface ListConfig<T> {
  columns?: Array<keyof T & string>;
  defaultSort?: { field: keyof T & string; order: 'asc' | 'desc' };
  pageSize?: number;
  export?: boolean | { formats: Array<'csv' | 'xlsx'> };
}

export interface FormConfig<T> {
  fields?: Array<keyof T & string>;
  steps?: Array<{ title: I18nText; fields: Array<keyof T & string> }>;
  mode?: 'page' | 'modal' | 'drawer';
}

export type ShowConfig<T> = { fields?: Array<keyof T & string> };

/** Une page générée à partir de sa config, une page écrite à la main, ou `false` pour ne pas l'avoir. */
export type PageDefinition<C> = C | ComponentType | false;

export interface RelationConfig {
  type: 'belongsTo' | 'hasMany';
  resource: string;
  foreignKey: string;
  labelField?: string;
}

export interface ResourceDefinition<T extends BaseRecord = BaseRecord> {
  /** Identifiant technique : URL `/name` et clés i18n `resources.<name>.*`. */
  name: string;
  /** URL de base. Défaut : `/<name>`. */
  path?: string;
  icon?: ReactNode;
  /** Libellé. Défaut : clé `resources.<name>.label`, sinon le nom mis en forme. */
  label?: I18nText;
  menu?: ResourceMenuOptions;
  /** Champ identifiant. Défaut : 'id'. */
  idField?: keyof T & string;
  /** Titre d'un enregistrement (breadcrumb, confirmations). */
  recordTitle?: (record: T) => string;
  /** Nom d'un data provider nommé (phase 3). */
  dataProvider?: string;
  fields?: FieldMap<T>;
  list?: PageDefinition<ListConfig<T>>;
  create?: PageDefinition<FormConfig<T>>;
  edit?: PageDefinition<FormConfig<T>>;
  show?: PageDefinition<ShowConfig<T>>;
  relations?: Record<string, RelationConfig>;
  access?: AccessConfig<T>;
}

export type PageAction = 'list' | 'create' | 'edit' | 'show';

/** Resource normalisée par `defineResource`. */
export interface Resource<T extends BaseRecord = BaseRecord> extends ResourceDefinition<T> {
  readonly path: string;
  readonly idField: keyof T & string;
  /** Pages présentes : générées (config) ou écrites à la main (composant). */
  readonly pages: Partial<Record<PageAction, { component?: ComponentType }>>;
}
