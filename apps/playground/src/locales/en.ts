import { defineMessages } from '@bnc/ui';

// Project keys, added to the package's English messages.
export default defineMessages({
  resources: {
    products: { label: 'Products' },
    categories: { label: 'Categories' },
    orders: { label: 'Orders' },
    invoices: { label: 'Invoices' },
    users: { label: 'Users' },
  },
  menuGroups: {
    catalog: 'Catalog',
    sales: 'Sales',
    admin: 'Administration',
    dev: 'Development',
  },
  app: {
    login: { demoAccounts: 'Demo accounts', password: 'Password:' },
    reports: {
      title: 'Reports',
      subtitle: 'Custom route, restricted to admin and editor roles.',
      revenue: 'Revenue',
      orders: 'Orders',
    },
    categories: { custom: 'Hand-written list page' },
    showcase: 'Components',
  },
});
