import { FileTextOutlined, ShoppingCartOutlined } from '@ant-design/icons';
import { defineResource } from '@bnc/ui';

// Commandes : lecture seule (pas de création ni d'édition).
export const orders = defineResource({
  name: 'orders',
  icon: <ShoppingCartOutlined />,
  menu: { order: 30, group: 'sales' },
  create: false,
  edit: false,
  access: { list: ['admin', 'editor'], show: ['admin', 'editor'] },
});

// Factures : imbriquées sous Commandes dans le menu.
export const invoices = defineResource({
  name: 'invoices',
  icon: <FileTextOutlined />,
  menu: { group: 'sales', parent: 'orders' },
  create: false,
  access: { list: ['admin'], show: ['admin'], edit: ['admin'] },
});
