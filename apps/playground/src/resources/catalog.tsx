import { TagsOutlined } from '@ant-design/icons';
import { defineResource } from '@bnc/ui';
import { CategoryList } from '../pages/CategoryList';

export { products, type Product } from './products';

export interface Category {
  id: number;
  name: string;
  slug: string;
  color: string;
}

// Liste écrite à la main (useList), le reste généré : création en modal, fiche avec ses produits.
export const categories = defineResource<Category>({
  name: 'categories',
  icon: <TagsOutlined />,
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
  list: CategoryList,
  create: { mode: 'modal' },
  edit: { mode: 'modal' },
  access: {
    create: ['admin', 'editor'],
    edit: ['admin', 'editor'],
    delete: ['admin'],
  },
});
