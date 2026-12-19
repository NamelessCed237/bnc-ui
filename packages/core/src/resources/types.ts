import type { ComponentType, ReactNode } from 'react';

/**
 * Icône : un nom (ex. 'shopping', 'account-group', 'cash'), affiché par chaque plateforme
 * (Ant Design sur le web, Material Community Icons sur mobile), ou un élément React (web seulement).
 * Les noms sont ceux de Material Community Icons : https://pictogrammers.com/library/mdi/
 */
export type ResourceIcon = string | ReactNode;

/**
 * Règle de validation d'un champ, commune au web et au mobile.
 * Même forme que les règles d'Ant Design : le web les lui passe telles quelles.
 */
export interface FieldRule {
  required?: boolean;
  /** Type attendu de la valeur. */
  type?: 'string' | 'number' | 'boolean' | 'integer' | 'float' | 'email' | 'url' | 'date' | 'array';
  pattern?: RegExp;
  /** Longueur minimale (texte, liste) ou valeur minimale (nombre). */
  min?: number;
  /** Longueur maximale (texte, liste) ou valeur maximale (nombre). */
  max?: number;
  /** Longueur exacte. */
  len?: number;
  /** Refuse une valeur faite seulement d'espaces. */
  whitespace?: boolean;
  /** Message d'erreur. Défaut : celui de la plateforme. */
  message?: string;
  /** Validation libre : rejeter (ou lever une erreur) avec le message à afficher. */
  validator?: (rule: FieldRule, value: unknown) => Promise<void> | void;
}
import type { CrudFilter } from '../data/types';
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

/**
 * Accès à un champ selon les rôles :
 * - une règle seule : qui voit le champ (colonne, filtre, détail, export, formulaire) ;
 * - `{ view, edit }` : qui le voit, et qui peut le modifier (sinon il est affiché en lecture seule).
 *   `edit` absent : mêmes droits que `view`.
 */
export type FieldAccess<T = BaseRecord> =
  AccessRule<T> | { view?: AccessRule<T>; edit?: AccessRule<T> };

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

/** Type de champ : il choisit la saisie (formulaire), l'affichage (tableau, détail) et le filtre. */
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
  /** Défaut : clé `resources.<resource>.options.<champ>.<valeur>`, sinon la valeur mise en forme. */
  label?: I18nText;
  /** Couleur du tag dans le tableau et le détail (couleur antd ou CSS). */
  color?: string;
}

/** Props reçues par une saisie sur mesure (`input`). */
export interface FieldInputProps<V = unknown> {
  value: V | undefined;
  onChange: (value: V | undefined) => void;
  disabled?: boolean;
  id?: string;
}

export interface FieldConfig<T = BaseRecord, V = unknown> {
  type: FieldType;
  /** Défaut : clé `resources.<resource>.fields.<champ>`, sinon le nom mis en forme. */
  label?: I18nText;
  /** Aide sous le champ du formulaire. */
  help?: I18nText;
  placeholder?: I18nText;
  required?: boolean;
  /** Règles de validation ajoutées à celles du type (required, email, url). */
  rules?: FieldRule[];
  /** Options de `select`, `multiselect` et `tags` : liste, ou chargement asynchrone. */
  options?: Array<FieldOption | string | number> | (() => Promise<FieldOption[]>);
  /** Nom de la relation (dans `relations`) pour le type `relation`. */
  relation?: string;
  /** Plusieurs valeurs : relation multiple, envoi de plusieurs fichiers. */
  multiple?: boolean;
  /** Devise des champs `money` (code ISO 4217). Défaut : `config.formats.currency`. */
  currency?: string;
  /** Valeur initiale à la création. */
  defaultValue?: V;
  /** Saisie affichée seulement si la condition est vraie (valeurs courantes du formulaire). */
  visibleWhen?: (values: Partial<T>) => boolean;
  /** false : absent des formulaires (champ calculé par le backend). */
  editable?: boolean;
  /** false : absent des colonnes par défaut du tableau. */
  listed?: boolean;
  /**
   * Rôles qui voient (et modifient) ce champ. Un champ invisible pour l'utilisateur disparaît
   * partout : colonnes, filtres, recherche, tri, cartes, détail, export et formulaires.
   * Ex. `access: ['admin']`, ou `access: { view: ['admin', 'editor'], edit: ['admin'] }`.
   */
  access?: FieldAccess<T>;
  sortable?: boolean;
  /** true : filtre selon le type ; ou un filtre précis. */
  filterable?: boolean | 'select' | 'range' | 'date-range';
  /** Inclus dans la recherche plein texte. */
  searchable?: boolean;
  /** Largeur de la colonne, en px. */
  width?: number;
  /** Props passées au composant antd de saisie (min, max, maxLength, rows…). */
  inputProps?: Record<string, unknown>;
  /** Affichage sur mesure (tableau et détail). */
  render?: (value: V, record: T) => ReactNode;
  /** Saisie sur mesure. */
  input?: (props: FieldInputProps<V>) => ReactNode;
  /**
   * Affichage et saisie sur mesure pour le mobile (@bncui/native). `render` et `input` ci-dessus
   * rendent des éléments web : le mobile les ignore et utilise ceux-ci, sinon le rendu par défaut du type.
   */
  native?: {
    render?: (value: V, record: T) => ReactNode;
    input?: (props: FieldInputProps<V>) => ReactNode;
  };
}

export type FieldMap<T> = { [K in keyof T]?: FieldConfig<T, T[K]> };

type FieldKey<T> = keyof T & string;

/** Colonne du tableau : un champ, éventuellement avec un titre, une largeur ou un rendu propre. */
export interface ColumnConfig<T> {
  field: FieldKey<T>;
  title?: I18nText;
  width?: number;
  fixed?: 'left' | 'right';
  render?: (value: unknown, record: T) => ReactNode;
  /** Colonne masquée au départ : l'utilisateur peut l'afficher avec le choix des colonnes. */
  defaultHidden?: boolean;
}

export interface ListConfig<T> {
  /** Colonnes, dans l'ordre. Défaut : les champs déclarés (sauf textarea, password et `listed: false`). */
  columns?: Array<FieldKey<T> | ColumnConfig<T>>;
  defaultSort?: { field: FieldKey<T>; order: 'asc' | 'desc' };
  /** Défaut : 10. */
  pageSize?: number;
  /** Export de la liste filtrée. true : CSV et Excel. */
  export?: boolean | { formats: Array<'csv' | 'xlsx'> };
  /** Filtres toujours appliqués, invisibles pour l'utilisateur. */
  permanentFilters?: CrudFilter[];
  /** Clic sur une ligne. Défaut : 'show' si la page existe. */
  rowClick?: 'show' | 'edit' | false;
  /**
   * Choix des colonnes par l'utilisateur (parmi celles que ses rôles lui permettent de voir),
   * mémorisé sur l'appareil. Défaut : true.
   */
  columnSettings?: boolean;
}

/** Schéma de validation conforme à Standard Schema (zod 4, valibot, arktype…). */
export interface StandardSchema<Output = unknown> {
  readonly '~standard': {
    readonly version: 1;
    readonly vendor: string;
    readonly validate: (
      value: unknown,
    ) => StandardSchemaResult<Output> | Promise<StandardSchemaResult<Output>>;
  };
}

export type StandardSchemaResult<Output> =
  | { readonly value: Output; readonly issues?: undefined }
  | {
      readonly issues: ReadonlyArray<{
        readonly message: string;
        readonly path?: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }>;
      }>;
    };

export interface FormStep<T> {
  title: I18nText;
  fields: Array<FieldKey<T>>;
}

export interface FormConfig<T> {
  /** Champs du formulaire, dans l'ordre. Défaut : tous les champs modifiables. */
  fields?: Array<FieldKey<T>>;
  /** Formulaire en étapes (chaque étape est validée avant la suivante). */
  steps?: Array<FormStep<T>>;
  /** Validation globale, en plus des règles des champs. */
  schema?: StandardSchema;
  /** 'page' (défaut), ou par-dessus la liste dans une 'modal' ou un 'drawer'. */
  mode?: 'page' | 'modal' | 'drawer';
  /** Largeur de la modal ou du drawer, en px. */
  width?: number;
  /** Nombre de colonnes du formulaire (1 ou 2). Défaut : 1. */
  columns?: 1 | 2;
  /** Valeurs initiales à la création (en plus des `defaultValue` des champs). */
  initialValues?: Partial<T>;
  /** Transforme les valeurs avant l'envoi. */
  transform?: (values: Partial<T>) => Record<string, unknown>;
}

export interface ShowConfig<T> {
  /** Champs affichés. Défaut : tous. */
  fields?: Array<FieldKey<T>>;
  /** Colonnes de la fiche. Défaut : 2. */
  columns?: number;
  /** Relations `hasMany` affichées en tableau sous la fiche. Défaut : toutes. */
  relations?: string[] | false;
}

/** Une page générée à partir de sa config, une page écrite à la main, ou `false` pour ne pas l'avoir. */
export type PageDefinition<C> = C | ComponentType | false;

export interface RelationConfig {
  /** belongsTo : ce champ contient l'id d'un autre enregistrement. hasMany : d'autres enregistrements pointent ici. */
  type: 'belongsTo' | 'hasMany';
  resource: string;
  /** belongsTo : champ de cette resource. hasMany : champ de la resource liée. */
  foreignKey: string;
  /** Champ affiché de la resource liée. Défaut : son `recordTitle`, sinon 'name', 'title', 'label', puis l'id. */
  labelField?: string;
  /** Titre du tableau (hasMany). */
  label?: I18nText;
}

/** Outils passés aux actions personnalisées. */
export interface ActionHelpers {
  update: (variables: Record<string, unknown>) => Promise<unknown>;
  navigate: (to: string) => void;
  refresh: () => Promise<unknown>;
}

export interface RowActionConfig<T> {
  /** Identifiant : il sert aussi de clé d'accès (`access.<key>`) et de clé i18n `resources.<resource>.actions.<key>`. */
  key: string;
  label?: I18nText;
  icon?: ResourceIcon;
  danger?: boolean;
  /** Masquée pour cet enregistrement. */
  hidden?: (record: T) => boolean;
  /** Demande une confirmation. Une chaîne remplace le message par défaut. */
  confirm?: boolean | I18nText;
  onClick: (context: ActionHelpers & { record: T }) => unknown;
}

export interface BulkActionConfig<T> {
  key: string;
  label?: I18nText;
  icon?: ResourceIcon;
  danger?: boolean;
  confirm?: boolean | I18nText;
  onClick: (context: {
    ids: Id[];
    records: T[];
    updateMany: (ids: Id[], variables: Record<string, unknown>) => Promise<unknown>;
    deleteMany: (ids: Id[]) => Promise<unknown>;
    clearSelection: () => void;
    refresh: () => Promise<unknown>;
  }) => unknown;
}

export interface ToolbarActionConfig {
  key: string;
  label?: I18nText;
  icon?: ResourceIcon;
  onClick: (context: {
    navigate: (to: string) => void;
    refresh: () => Promise<unknown>;
  }) => unknown;
}

export interface ResourceActions<T> {
  /** Défaut : ['show', 'edit', 'delete'] (selon les pages présentes). */
  row?: Array<'show' | 'edit' | 'delete' | RowActionConfig<T>>;
  /** Défaut : ['delete']. */
  bulk?: Array<'delete' | BulkActionConfig<T>>;
  /** Défaut : ['create', 'export'] (selon la config). */
  toolbar?: Array<'create' | 'export' | ToolbarActionConfig>;
}

export interface ResourceDefinition<T extends BaseRecord = BaseRecord> {
  /** Identifiant technique : URL `/name` et clés i18n `resources.<name>.*`. */
  name: string;
  /** URL de base. Défaut : `/<name>`. */
  path?: string;
  icon?: ResourceIcon;
  /** Libellé. Défaut : clé `resources.<name>.label`, sinon le nom mis en forme. */
  label?: I18nText;
  menu?: ResourceMenuOptions;
  /** Champ identifiant. Défaut : 'id'. */
  idField?: keyof T & string;
  /** Titre d'un enregistrement (breadcrumb, confirmations). */
  recordTitle?: (record: T) => string;
  /** Nom d'un provider de `config.dataProviders`. Défaut : le provider principal. */
  dataProvider?: string;
  fields?: FieldMap<T>;
  list?: PageDefinition<ListConfig<T>>;
  create?: PageDefinition<FormConfig<T>>;
  edit?: PageDefinition<FormConfig<T>>;
  show?: PageDefinition<ShowConfig<T>>;
  relations?: Record<string, RelationConfig>;
  actions?: ResourceActions<T>;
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
