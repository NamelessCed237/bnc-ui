import { defineResource, type TaskColumn, type TaskItem, type TaskPerson } from '@bncui/ui';

/** Tâches de la démo : droits de la resource, colonnes du tableau et données de départ. */
export const tasks = defineResource({
  name: 'tasks',
  // Affichées par la page Tâches : pas de pages générées.
  list: false,
  create: false,
  edit: false,
  show: false,
  access: { create: ['admin', 'editor'], edit: ['admin', 'editor'], delete: ['admin'] },
});

export const taskColumns: TaskColumn[] = [
  { key: 'todo', title: 'app.tasks.columns.todo', icon: '✏️' },
  { key: 'doing', title: 'app.tasks.columns.doing', icon: '🔧' },
  { key: 'review', title: 'app.tasks.columns.review', icon: '👀' },
  { key: 'done', title: 'app.tasks.columns.done', icon: '✅', done: true },
];

export const people: TaskPerson[] = [
  { id: 1, name: 'Alice Admin' },
  { id: 4, name: 'Nina Martin' },
  { id: 5, name: 'Omar Benali' },
  { id: 6, name: 'Léa Dubois' },
];
const [alice, nina, omar, lea] = people as [TaskPerson, TaskPerson, TaskPerson, TaskPerson];

const day = (offset: number) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');
};
const moment = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString();

/** Illustration locale (SVG), sans service d'images externe. */
function cover(from: string, to: string, shapes: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 130"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="320" height="130" fill="url(#g)"/>${shapes}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const components = cover(
  '#e6f0ff',
  '#c7d2fe',
  '<g stroke="#fff" stroke-width="3"><rect x="48" y="44" width="108" height="40" rx="12" fill="#1f2937" transform="rotate(-10 102 64)"/><rect x="146" y="58" width="46" height="46" rx="12" fill="#16a34a"/><rect x="198" y="38" width="46" height="46" rx="12" fill="#f59e0b" transform="rotate(12 221 61)"/><circle cx="262" cy="82" r="22" fill="#4f46e5"/></g>',
);
const wireframes = cover(
  '#f3f4f6',
  '#d1d5db',
  '<g fill="#fff" stroke="#9ca3af"><rect x="60" y="30" width="90" height="84" rx="6" transform="rotate(-6 105 72)"/><rect x="172" y="28" width="90" height="84" rx="6" transform="rotate(7 217 70)"/><rect x="112" y="22" width="96" height="92" rx="6"/></g><g fill="#9ca3af"><rect x="124" y="34" width="50" height="7" rx="3"/><rect x="124" y="50" width="72" height="28" rx="4"/><rect x="124" y="88" width="40" height="12" rx="4" fill="#4f46e5"/></g>',
);

export const taskSeed: TaskItem[] = [
  {
    id: 1,
    title: 'Design system',
    description: 'Créer les composants de base : boutons, champs, cartes et modales.',
    status: 'todo',
    order: 1,
    priority: 8,
    category: { label: 'UI/UX Design', color: 'purple' },
    cover: components,
    assignees: [nina, omar],
    progress: 65,
    createdAt: moment(-12),
    dueDate: day(6),
  },
  {
    id: 2,
    title: 'Recherche utilisateurs',
    description: 'Définir le public visé et préparer cinq entretiens.',
    status: 'todo',
    order: 2,
    priority: 6,
    category: { label: 'UI/UX Design', color: 'purple' },
    assignees: [omar, lea],
    progress: 60,
    createdAt: moment(-9),
    dueDate: day(9),
  },
  {
    id: 3,
    title: 'Installation du front-end',
    description: 'Choisir les outils, créer le dépôt et la première page.',
    status: 'todo',
    order: 3,
    priority: 3,
    category: { label: 'Développement', color: 'orange' },
    assignees: [lea, alice],
    progress: 35,
    createdAt: moment(-7),
    dueDate: day(14),
  },
  {
    id: 4,
    title: 'Nouvelle charte graphique',
    description:
      'Rédiger une charte complète qui définit l’identité visuelle et verbale de la marque. Elle servira de référence aux équipes et aux partenaires.',
    status: 'doing',
    order: 1,
    priority: 8,
    category: { label: 'Graphisme', color: 'magenta' },
    assignees: [nina, alice],
    createdAt: moment(-16),
    dueDate: day(3),
    attachments: [
      { id: 1, name: 'Brief design.pdf', size: 2_450_000 },
      { id: 2, name: 'Présentation entreprise.pdf', size: 5_250_000 },
    ],
    subtasks: [
      {
        id: 1,
        title: 'Définir l’identité (mission, vision, valeurs)',
        description: 'Rédiger les éléments centraux : mission, vision et valeurs de la marque.',
        assignee: nina,
        dueDate: day(3),
      },
      { id: 2, title: 'Écrire des exemples de messages et de slogans', done: true },
      { id: 3, title: 'Maquettes pour le site, le mobile et l’imprimé' },
    ],
    comments: [
      { id: 1, author: omar, text: 'Le brief est à jour.', createdAt: moment(-2) },
      { id: 2, author: nina, text: 'Merci, je commence les maquettes.', createdAt: moment(-1) },
    ],
    activities: [
      { id: 1, author: alice, text: 'Tâche créée', createdAt: moment(-16) },
      { id: 2, author: nina, text: 'Passée en cours', createdAt: moment(-4) },
    ],
  },
  {
    id: 5,
    title: 'Variantes de wireframes',
    description: 'Dessiner deux propositions détaillées pour la page d’accueil.',
    status: 'doing',
    order: 2,
    priority: 7,
    category: { label: 'Gestion de projet', color: 'blue' },
    cover: wireframes,
    assignees: [omar, nina],
    progress: 55,
    createdAt: moment(-10),
    dueDate: day(-1),
  },
  {
    id: 6,
    title: 'Textes de la page d’accueil',
    description: 'Relire et valider les textes avant la mise en ligne.',
    status: 'review',
    order: 1,
    priority: 5,
    category: { label: 'Contenu', color: 'cyan' },
    assignees: [lea],
    progress: 90,
    createdAt: moment(-8),
    dueDate: day(2),
  },
  {
    id: 7,
    title: 'Choix du nom de domaine',
    status: 'done',
    order: 1,
    priority: 2,
    category: { label: 'Gestion de projet', color: 'blue' },
    assignees: [alice],
    progress: 100,
    createdAt: moment(-20),
    dueDate: day(-10),
  },
];
