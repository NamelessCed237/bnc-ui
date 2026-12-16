// Données de démo, générées de façon déterministe (mêmes données à chaque réinitialisation).

function random(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const rand = random(42);
const pick = <T>(items: T[]): T => items[Math.floor(rand() * items.length)]!;
const between = (min: number, max: number) => Math.round(min + rand() * (max - min));
const daysAgo = (days: number) =>
  new Date(Date.UTC(2026, 11, 15) - days * 86_400_000).toISOString();

const HUES = [0, 215, 275, 140, 28, 190, 320];

/** Visuel local (SVG) : pas de dépendance à un service d'images externe. */
function picture(name: string, categoryId: number): string {
  const hue = HUES[categoryId] ?? 215;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 70% 62%)"/><stop offset="1" stop-color="hsl(${hue + 30} 70% 42%)"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><text x="200" y="250" font-family="system-ui,sans-serif" font-size="160" font-weight="700" fill="white" fill-opacity="0.9" text-anchor="middle">${name.charAt(0)}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export const categories = [
  { id: 1, name: 'Informatique', slug: 'informatique', color: 'blue' },
  { id: 2, name: 'Audio', slug: 'audio', color: 'purple' },
  { id: 3, name: 'Maison', slug: 'maison', color: 'green' },
  { id: 4, name: 'Sport', slug: 'sport', color: 'orange' },
  { id: 5, name: 'Bureau', slug: 'bureau', color: 'cyan' },
  { id: 6, name: 'Jeux', slug: 'jeux', color: 'magenta' },
];

const NAMES: Record<number, string[]> = {
  1: [
    'Clavier mécanique',
    'Souris sans fil',
    'Écran 27 pouces',
    'Dock USB-C',
    'Webcam HD',
    'SSD 1 To',
    'Hub 7 ports',
  ],
  2: [
    'Casque Bluetooth',
    'Enceinte portable',
    'Micro USB',
    'Écouteurs sport',
    'Barre de son',
    'Platine vinyle',
  ],
  3: [
    'Lampe connectée',
    'Bouilloire inox',
    'Plaid laine',
    'Diffuseur d’arômes',
    'Horloge murale',
    'Coussin lin',
  ],
  4: [
    'Tapis de yoga',
    'Gourde isotherme',
    'Corde à sauter',
    'Haltères 5 kg',
    'Sac de sport',
    'Montre cardio',
  ],
  5: [
    'Lampe de bureau',
    'Carnet A5',
    'Support d’écran',
    'Fauteuil ergonomique',
    'Agenda 2027',
    'Stylo plume',
  ],
  6: [
    'Jeu de société',
    'Puzzle 1000 pièces',
    'Manette sans fil',
    'Cartes à jouer',
    'Échiquier bois',
    'Casse-tête',
  ],
};

const STATUSES = ['draft', 'published', 'published', 'published', 'archived'] as const;

export const products = Array.from({ length: 48 }, (_, index) => {
  const categoryId = (index % 6) + 1;
  const names = NAMES[categoryId]!;
  const status = pick([...STATUSES]);
  const price = between(9, 480) + 0.9;
  const featured = rand() > 0.75;
  return {
    id: index + 1,
    name: `${names[Math.floor(index / 6) % names.length]}${index >= 36 ? ' Pro' : ''}`,
    sku: `SKU-${String(1000 + index * 7)}`,
    description: 'Produit de démonstration, généré pour le playground.',
    price,
    stock: between(0, 140),
    status,
    categoryId,
    featured,
    promoPrice: featured ? Math.round(price * 0.85 * 100) / 100 : undefined,
    images: [picture(names[Math.floor(index / 6) % names.length]!, categoryId)],
    publishedAt: status === 'draft' ? undefined : daysAgo(between(1, 400)),
  };
});

export const users = [
  {
    id: 1,
    name: 'Alice Admin',
    email: 'admin@demo.test',
    role: 'admin',
    active: true,
    createdAt: daysAgo(700),
  },
  {
    id: 2,
    name: 'Eddy Editor',
    email: 'editor@demo.test',
    role: 'editor',
    active: true,
    createdAt: daysAgo(500),
  },
  {
    id: 3,
    name: 'Vera Viewer',
    email: 'viewer@demo.test',
    role: 'viewer',
    active: true,
    createdAt: daysAgo(300),
  },
  {
    id: 4,
    name: 'Nina Martin',
    email: 'nina@demo.test',
    role: 'editor',
    active: true,
    createdAt: daysAgo(120),
  },
  {
    id: 5,
    name: 'Omar Benali',
    email: 'omar@demo.test',
    role: 'viewer',
    active: false,
    createdAt: daysAgo(90),
  },
  {
    id: 6,
    name: 'Léa Dubois',
    email: 'lea@demo.test',
    role: 'viewer',
    active: true,
    createdAt: daysAgo(30),
  },
];

const CUSTOMERS = [
  'Camille Laurent',
  'Hugo Bernard',
  'Inès Moreau',
  'Lucas Petit',
  'Chloé Garnier',
  'Yanis Roux',
  'Sarah Fontaine',
];

export const orders = Array.from({ length: 36 }, (_, index) => ({
  id: 1001 + index,
  reference: `CMD-${String(2026_0001 + index)}`,
  customer: pick(CUSTOMERS),
  total: between(25, 1200) + 0.5,
  status: pick(['pending', 'paid', 'paid', 'shipped', 'shipped', 'cancelled']),
  createdAt: daysAgo(index * 9 + between(0, 6)),
}));

export const invoices = orders
  .filter((order) => order.status !== 'cancelled' && order.status !== 'pending')
  .map((order, index) => ({
    id: index + 1,
    number: `FAC-${String(5000 + index)}`,
    orderId: order.id,
    amount: order.total,
    paid: order.status === 'shipped' || rand() > 0.3,
    issuedAt: order.createdAt.slice(0, 10),
  }));

export const seed = { categories, products, users, orders, invoices };
