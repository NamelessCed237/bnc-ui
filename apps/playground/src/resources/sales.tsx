import { FileTextOutlined, ShoppingCartOutlined } from '@ant-design/icons';
import { defineResource } from '@bnc/ui';

export interface Order {
  id: number;
  reference: string;
  customer: string;
  total: number;
  status: 'pending' | 'paid' | 'shipped' | 'cancelled';
  createdAt: string;
}

// Commandes : lecture seule (pas de création ni d'édition), factures liées sur la fiche.
export const orders = defineResource<Order>({
  name: 'orders',
  icon: <ShoppingCartOutlined />,
  menu: { order: 30, group: 'sales' },
  recordTitle: (order) => order.reference,
  fields: {
    reference: { type: 'text', searchable: true },
    customer: { type: 'text', searchable: true, sortable: true },
    total: { type: 'money', sortable: true, filterable: true },
    status: {
      type: 'select',
      filterable: true,
      options: [
        { value: 'pending', color: 'gold' },
        { value: 'paid', color: 'blue' },
        { value: 'shipped', color: 'green' },
        { value: 'cancelled', color: 'red' },
      ],
    },
    createdAt: { type: 'datetime', sortable: true, filterable: true },
  },
  relations: {
    invoices: { type: 'hasMany', resource: 'invoices', foreignKey: 'orderId' },
  },
  list: { defaultSort: { field: 'createdAt', order: 'desc' }, export: { formats: ['csv'] } },
  create: false,
  edit: false,
  actions: { row: ['show'], bulk: [] },
  access: {
    list: ['admin', 'editor'],
    show: ['admin', 'editor'],
    export: ['admin', 'editor'],
    delete: [],
  },
});

export interface Invoice {
  id: number;
  number: string;
  orderId: number;
  amount: number;
  paid: boolean;
  issuedAt: string;
}

// Factures : imbriquées sous Commandes dans le menu.
export const invoices = defineResource<Invoice>({
  name: 'invoices',
  icon: <FileTextOutlined />,
  menu: { group: 'sales', parent: 'orders' },
  recordTitle: (invoice) => invoice.number,
  fields: {
    number: { type: 'text', searchable: true, editable: false },
    orderId: { type: 'relation', relation: 'order', filterable: true, editable: false },
    amount: { type: 'money', sortable: true, editable: false },
    paid: { type: 'boolean', filterable: true },
    issuedAt: { type: 'date', sortable: true, filterable: true },
  },
  relations: {
    order: {
      type: 'belongsTo',
      resource: 'orders',
      foreignKey: 'orderId',
      labelField: 'reference',
    },
  },
  list: { defaultSort: { field: 'issuedAt', order: 'desc' } },
  create: false,
  access: { list: ['admin'], show: ['admin'], edit: ['admin'], delete: ['admin'] },
});
