import { defineMessages } from '@bncui/core';

// Project keys, added to the package's English messages.
export default defineMessages({
  resources: {
    products: {
      label: 'Products',
      fields: {
        name: 'Name',
        sku: 'SKU',
        description: 'Description',
        price: 'Price',
        stock: 'Stock',
        status: 'Status',
        categoryId: 'Category',
        featured: 'Featured',
        promoPrice: 'Promo price',
        images: 'Images',
        publishedAt: 'Published at',
      },
      options: { status: { draft: 'Draft', published: 'Published', archived: 'Archived' } },
      steps: { general: 'General', pricing: 'Pricing and stock', media: 'Media and publishing' },
      actions: { publish: 'Publish', archive: 'Archive' },
    },
    categories: {
      label: 'Categories',
      fields: { name: 'Name', slug: 'URL slug', color: 'Color' },
    },
    orders: {
      label: 'Orders',
      fields: {
        reference: 'Reference',
        customer: 'Customer',
        total: 'Total',
        status: 'Status',
        createdAt: 'Date',
      },
      options: {
        status: { pending: 'Pending', paid: 'Paid', shipped: 'Shipped', cancelled: 'Cancelled' },
      },
    },
    invoices: {
      label: 'Invoices',
      fields: {
        number: 'Number',
        orderId: 'Order',
        amount: 'Amount',
        paid: 'Paid',
        issuedAt: 'Issued on',
      },
    },
    users: {
      label: 'Users',
      fields: {
        name: 'Name',
        email: 'Email',
        role: 'Role',
        active: 'Active',
        createdAt: 'Created on',
      },
      options: { role: { admin: 'Administrator', editor: 'Editor', viewer: 'Viewer' } },
    },
  },
  menuGroups: {
    catalog: 'Catalog',
    sales: 'Sales',
    admin: 'Administration',
    dev: 'Development',
  },
  app: {
    tasks: {
      title: 'My tasks',
      create: 'Create',
      help: 'Get help',
      columns: { todo: 'To do', doing: 'In progress', review: 'In review', done: 'Done' },
    },
    login: { demoAccounts: 'Demo accounts', password: 'Password:' },
    reports: {
      title: 'Reports',
      subtitle: 'Custom route, restricted to admin and editor roles.',
      revenue: 'Revenue',
      orders: 'Orders',
      vsLastMonth: 'vs last month',
      revenueByMonth: 'Revenue by month',
      productsByStatus: 'Products by status',
    },
    categories: {
      custom: 'Hand-written list page, using useList',
      products_one: '{{count}} product',
      products_other: '{{count}} products',
    },
    resourceDemo: {
      title: 'Resource components',
      subtitle: 'ResourceSelect, ResourceTable, ResourceForm… used in a hand-written page.',
      published: 'Published products',
      pickCategory: 'Pick a category',
      pickProduct: 'Pick a product',
      detailsHint: 'Pick a product to show its details with ResourceDetails.',
    },
    showcase: 'Components',
  },
});
