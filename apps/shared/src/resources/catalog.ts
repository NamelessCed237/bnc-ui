import { defineResource } from '@bncui/core';

export { products, type Product } from './products';

export interface Category {
  id: number;
  name: string;
  slug: string;
  color: string;
}

// Création en modal, fiche avec ses produits. Le web remplace la liste par une page écrite à la main.
export const categories = defineResource<Category>({
  name: 'categories',
  icon: 'tag-multiple',
  menu: { order: 20, group: 'catalog' },
  recordTitle: (category) => category.name,
  fields: {
    name: { type: 'text', required: true, searchable: true },
    slug: { type: 'text', required: true, rules: [{ pattern: /^[a-z0-9-]+$/ }] },
    color: { type: 'select', options: ['blue', 'purple', 'green', 'orange', 'cyan', 'magenta'] },
  },
  relations: {
    products: { type: 'hasMany', resource: 'products', foreignKey: 'categoryId' },
  },
  create: { mode: 'modal' },
  edit: { mode: 'modal' },
  access: {
    create: ['admin', 'editor'],
    edit: ['admin', 'editor'],
    delete: ['admin'],
  },
});
