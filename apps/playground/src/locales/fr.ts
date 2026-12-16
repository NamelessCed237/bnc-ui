import { defineMessages } from '@bnc/ui';

// Clés propres au projet, ajoutées aux traductions françaises du package.
export default defineMessages({
  resources: {
    products: { label: 'Produits' },
    categories: { label: 'Catégories' },
    orders: { label: 'Commandes' },
    invoices: { label: 'Factures' },
    users: { label: 'Utilisateurs' },
  },
  menuGroups: {
    catalog: 'Catalogue',
    sales: 'Ventes',
    admin: 'Administration',
    dev: 'Développement',
  },
  app: {
    login: { demoAccounts: 'Comptes de démo', password: 'Mot de passe :' },
    reports: {
      title: 'Rapports',
      subtitle: 'Route personnalisée, réservée aux rôles admin et editor.',
      revenue: 'Chiffre d’affaires',
      orders: 'Commandes',
    },
    categories: { custom: 'Page de liste écrite à la main' },
    showcase: 'Composants',
  },
});
