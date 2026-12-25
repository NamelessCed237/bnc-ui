import { defineMessages } from '@bncui/core';

// Clés propres au projet, ajoutées aux traductions françaises du package.
export default defineMessages({
  resources: {
    products: {
      label: 'Produits',
      fields: {
        name: 'Nom',
        sku: 'Référence (SKU)',
        description: 'Description',
        price: 'Prix',
        stock: 'Stock',
        status: 'Statut',
        categoryId: 'Catégorie',
        featured: 'Mis en avant',
        promoPrice: 'Prix promo',
        images: 'Images',
        publishedAt: 'Publié le',
      },
      options: { status: { draft: 'Brouillon', published: 'Publié', archived: 'Archivé' } },
      steps: { general: 'Général', pricing: 'Prix et stock', media: 'Médias et publication' },
      actions: { publish: 'Publier', archive: 'Archiver' },
    },
    categories: {
      label: 'Catégories',
      fields: { name: 'Nom', slug: 'Identifiant URL', color: 'Couleur' },
      options: {
        color: {
          blue: 'Bleu',
          purple: 'Violet',
          green: 'Vert',
          orange: 'Orange',
          cyan: 'Cyan',
          magenta: 'Magenta',
        },
      },
    },
    orders: {
      label: 'Commandes',
      fields: {
        reference: 'Référence',
        customer: 'Client',
        total: 'Total',
        status: 'Statut',
        createdAt: 'Date',
      },
      options: {
        status: { pending: 'En attente', paid: 'Payée', shipped: 'Expédiée', cancelled: 'Annulée' },
      },
    },
    invoices: {
      label: 'Factures',
      fields: {
        number: 'Numéro',
        orderId: 'Commande',
        amount: 'Montant',
        paid: 'Payée',
        issuedAt: 'Émise le',
      },
    },
    users: {
      label: 'Utilisateurs',
      fields: { name: 'Nom', email: 'E-mail', role: 'Rôle', active: 'Actif', createdAt: 'Créé le' },
      options: { role: { admin: 'Administrateur', editor: 'Éditeur', viewer: 'Lecteur' } },
    },
  },
  menuGroups: {
    catalog: 'Catalogue',
    sales: 'Ventes',
    admin: 'Administration',
    dev: 'Développement',
  },
  app: {
    tasks: {
      title: 'Mes tâches',
      create: 'Créer',
      help: 'Aide',
      columns: { todo: 'À faire', doing: 'En cours', review: 'En revue', done: 'Terminé' },
    },
    login: { demoAccounts: 'Comptes de démo', password: 'Mot de passe :' },
    reports: {
      title: 'Rapports',
      subtitle: 'Route personnalisée, réservée aux rôles admin et editor.',
      revenue: 'Chiffre d’affaires',
      orders: 'Commandes',
      vsLastMonth: 'vs mois dernier',
      revenueByMonth: 'Chiffre d’affaires par mois',
      productsByStatus: 'Produits par statut',
    },
    categories: {
      custom: 'Page de liste écrite à la main, avec useList',
      products_one: '{{count}} produit',
      products_other: '{{count}} produits',
    },
    resourceDemo: {
      title: 'Composants resource',
      subtitle:
        'ResourceSelect, ResourceTable, ResourceForm… utilisés dans une page écrite à la main.',
      published: 'Produits publiés',
      pickCategory: 'Choisir une catégorie',
      pickProduct: 'Choisir un produit',
      detailsHint: 'Choisissez un produit pour afficher sa fiche avec ResourceDetails.',
    },
    showcase: 'Composants',
  },
});
