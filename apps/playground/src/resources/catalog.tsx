import { ShoppingOutlined, TagsOutlined } from '@ant-design/icons';
import { defineResource } from '@bnc/ui';
import { CategoryList } from '../pages/CategoryList';

export interface Product {
  id: number;
  name: string;
  sku: string;
  price: number;
  stock: number;
  status: 'draft' | 'published' | 'archived';
  categoryId: number;
}

export const products = defineResource<Product>({
  name: 'products',
  icon: <ShoppingOutlined />,
  menu: { order: 10, group: 'catalog' },
  recordTitle: (product) => product.name,
  fields: {
    name: { type: 'text', required: true, sortable: true, searchable: true },
    sku: { type: 'text', required: true },
    price: { type: 'money', required: true, sortable: true },
    stock: { type: 'number', sortable: true },
    status: { type: 'select', options: ['draft', 'published', 'archived'] },
    categoryId: { type: 'relation', relation: 'category' },
  },
  relations: {
    category: {
      type: 'belongsTo',
      resource: 'categories',
      foreignKey: 'categoryId',
      labelField: 'name',
    },
  },
  list: { columns: ['name', 'sku', 'price', 'stock', 'status'] },
  access: {
    list: ['admin', 'editor', 'viewer'],
    show: ['admin', 'editor', 'viewer'],
    create: ['admin', 'editor'],
    edit: ['admin', 'editor'],
    delete: ['admin'],
  },
});

export interface Category {
  id: number;
  name: string;
}

// Page de liste écrite à la main : remplace la page générée, le reste reste généré.
export const categories = defineResource<Category>({
  name: 'categories',
  icon: <TagsOutlined />,
  menu: { order: 20, group: 'catalog' },
  list: CategoryList,
  access: {
    create: ['admin', 'editor'],
    edit: ['admin', 'editor'],
    delete: ['admin'],
  },
});
