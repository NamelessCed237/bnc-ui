// @bncui/core : tout ce qu'un projet décrit une seule fois, pour le web comme pour le mobile.
// Aucune balise, aucun CSS, aucune dépendance au DOM ni à une bibliothèque d'interface.
// Les data providers sont importés à part : '@bncui/core/providers/rest', '/memory', '/refine'.

// Configuration partagée
export * from './config';
export * from './storage';
export { BncCoreProviders } from './BncCoreProviders';

// Couleurs du thème choisies par l'utilisateur
export * from './theme/colors';

// Paiements (le module serveur est importé à part : '@bncui/core/server/coinnective')
export * from './payments/types';
export * from './payments/providers';
export * from './payments/usePayment';

// Tâches : tableau par colonnes, liste, calendrier
export * from './tasks/types';
export * from './tasks/board';
export * from './tasks/useResourceTasks';

// Resources
export * from './resources/types';
export * from './resources/defineResource';
export * from './resources/registry';
export * from './resources/RegistryContext';
export * from './resources/menu';
export * from './text';

// Auth et permissions
export * from './auth/types';
export * from './auth/AuthContext';
export * from './access/AccessContext';

// Données
export * from './data';

// Routing (interface seulement : chaque plateforme fournit son adaptateur)
export * from './router/types';
export * from './router/RouterContext';

// i18n
export * from './i18n';

// Champs, listes et formulaires : logique commune aux écrans web et mobiles
export * from './fields/helpers';
export * from './fields/access';
export * from './fields/relations';
export * from './forms/validation';
export * from './forms/useResourceForm';
export * from './list/state';
export * from './list/filters';
export * from './list/columns';
export * from './list/useResourceList';
export * from './crud/actions';
export * from './crud/shared';
export { deepMerge } from './utils/deepMerge';
