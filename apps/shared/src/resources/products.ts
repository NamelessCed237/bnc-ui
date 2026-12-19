import { defineResource } from '@bncui/core';

export interface Product {
  id: number;
  name: string;
  sku: string;
  description?: string;
  price: number;
  stock: number;
  status: 'draft' | 'published' | 'archived';
  categoryId: number;
  featured: boolean;
  promoPrice?: number;
  images: string[];
  publishedAt?: string;
}

export const products = defineResource<Product>({
  name: 'products',
  icon: 'shopping',
  menu: { order: 10, group: 'catalog' },
  recordTitle: (product) => product.name,
  fields: {
    name: { type: 'text', required: true, sortable: true, searchable: true },
    sku: { type: 'text', required: true, searchable: true, rules: [{ pattern: /^SKU-\d+$/ }] },
    description: { type: 'textarea' },
    price: { type: 'money', required: true, sortable: true, filterable: true },
    stock: {
      type: 'number',
      sortable: true,
      rules: [{ type: 'number', min: 0 }],
      // Le stock est caché aux lecteurs ; les éditeurs le voient sans pouvoir le changer.
      access: { view: ['admin', 'editor'], edit: ['admin'] },
    },
    status: {
      type: 'select',
      required: true,
      filterable: true,
      defaultValue: 'draft',
      options: [
        { value: 'draft', color: 'default' },
        { value: 'published', color: 'green' },
        { value: 'archived', color: 'orange' },
      ],
    },
    categoryId: { type: 'relation', relation: 'category', required: true, filterable: true },
    featured: { type: 'boolean', filterable: true, listed: false },
    promoPrice: { type: 'money', visibleWhen: (values) => values.featured === true, listed: false },
    images: { type: 'image', multiple: true },
    publishedAt: { type: 'datetime', sortable: true, filterable: true },
  },
  relations: {
    category: { type: 'belongsTo', resource: 'categories', foreignKey: 'categoryId' },
  },
  list: {
    columns: [
      'images',
      'name',
      'sku',
      'categoryId',
      'price',
      'stock',
      'status',
      'publishedAt',
      // Proposée dans le choix des colonnes, masquée au départ.
      { field: 'featured', defaultHidden: true },
    ],
    defaultSort: { field: 'publishedAt', order: 'desc' },
    export: true,
  },
  create: {
    mode: 'drawer',
    steps: [
      { title: 'general', fields: ['name', 'sku', 'categoryId', 'description'] },
      { title: 'pricing', fields: ['price', 'stock', 'featured', 'promoPrice'] },
      { title: 'media', fields: ['images', 'status', 'publishedAt'] },
    ],
  },
  edit: { mode: 'drawer' },
  actions: {
    row: [
      'show',
      'edit',
      {
        key: 'publish',
        icon: 'check',
        hidden: (product) => product.status === 'published',
        confirm: true,
        onClick: ({ update }) => update({ status: 'published' }),
      },
      'delete',
    ],
    bulk: [
      'delete',
      {
        key: 'archive',
        icon: 'archive',
        confirm: true,
        onClick: ({ ids, updateMany }) => updateMany(ids, { status: 'archived' }),
      },
    ],
  },
  access: {
    list: ['admin', 'editor', 'viewer'],
    show: ['admin', 'editor', 'viewer'],
    create: ['admin', 'editor'],
    edit: ['admin', 'editor'],
    publish: ['admin', 'editor'],
    archive: ['admin', 'editor'],
    delete: ['admin'],
    export: ['admin', 'editor'],
  },
});
