# @bncui/core

Le cœur de bnc-ui, sans affichage : il ne contient ni balise HTML, ni CSS, ni composant React Native.
Il est utilisé par [`@bncui/ui`](../ui/README.md) (web, Ant Design) et [`@bncui/native`](../native/README.md)
(mobile, React Native Paper), qui le réexportent tous les deux.

On l'importe directement dans les fichiers lus par le web **et** le mobile : resources, traductions,
configuration commune.

```ts
// src/resources/products.ts
import { defineResource } from '@bncui/core';

export const products = defineResource<Product>({
  name: 'products',
  icon: 'shopping', // nom neutre : Ant Design sur le web, Material Design Icons sur mobile
  fields: {
    name: { type: 'text', required: true, searchable: true },
    price: { type: 'money', sortable: true },
  },
  access: { delete: ['admin'] },
});
```

```ts
// src/shared.ts
import { defineCoreConfig } from '@bncui/core';
import { products } from './resources/products';

export const sharedConfig = defineCoreConfig({
  app: { name: 'Mon app' },
  resources: [products],
  i18n: { defaultLocale: 'fr', fallbackLocale: 'en', locales: { fr: {}, en: {} } },
});
```

Le web passe `{ ...sharedConfig, theme, router, dataProvider }` à `defineConfig` de `@bncui/ui`, le mobile
`{ ...sharedConfig, storage, theme, dataProvider }` à `defineNativeConfig` de `@bncui/native`.
`bnc init --mobile` ([CLI](../cli/README.md)) crée ces fichiers.

## Contenu

- resources : `defineResource`, types de champs, relations, actions, règles d'accès par rôle ;
- données : `DataProvider`, `useList`, `useOne`, `useCreate`… (TanStack Query) ; providers REST,
  mémoire et Refine (`@bncui/core/providers/rest`, `/memory`, `/refine`) ;
- authentification et permissions : `AuthProvider`, `useAuth`, `useCan`, visibilité des champs ;
- i18n (i18next) : messages fr et en, formats de nombres, montants et dates ;
- validation : `validateField`, règles des champs et Standard Schema ;
- logique des écrans, pour une autre interface : `useResourceList`, `useResourceForm`,
  `useRecordActions`.

## Paiements avec CoinnectivePay

L'app appelle votre serveur, qui appelle CoinnectivePay. `@bncui/core/server/coinnective` fournit les
trois routes. Il utilise les API web standard (Node 20+, Hono, Next.js, Bun, Deno, Workers) et ne doit
**jamais** être importé dans l'app : il contient la clé API.

```ts
import { coinnective } from '@bncui/core/server/coinnective';

const payments = coinnective({
  apiKey: process.env.COINNECTIVE_API_KEY!, // portées payment:create et payment:read
  webhookSecret: process.env.COINNECTIVE_WEBHOOK_SECRET!,
  // En développement seulement : apiUrl, checkoutUrl et allowTest: true (faux argent)
}).handler({
  // Vérifiez ici que l'utilisateur a le droit de payer cette commande, et qu'elle est impayée.
  getOrder: async (orderId, request) => {
    const user = await currentUser(request);
    const order = await db.findUnpaidOrder(orderId, user.id);
    return order && { amountFcfa: order.total, description: `Commande ${order.reference}` };
  },
  // Une commande peut avoir plusieurs tentatives : gardez chaque paymentId.
  onCreated: ({ orderId, paymentId }) => db.addPayment(orderId, paymentId),
  // Peut arriver plusieurs fois, ou pour un paiement inconnu : la fonction doit le supporter.
  onPaid: ({ paymentId }) => db.markPaidOnce(paymentId),
});

// Hono
app.all('/api/payments', (c) => payments(c.req.raw));
app.all('/api/payments/*', (c) => payments(c.req.raw));
```

Dans CoinnectivePay, rubrique API & Webhooks, déclarez `https://<votre-domaine>/api/payments/webhook` pour
`payment.confirmed` et `payment.failed`. Cette route doit rester accessible sans connexion : sa
signature est vérifiée.

- `getOrder` rend `amountUsdt` (chaîne, `'25.50'`) ou `amountFcfa`, converti au cours du moment.
- Un paiement émis sur un réseau de test est refusé, sauf avec `allowTest: true`.
- `onFailed` (facultatif) reçoit les échecs. Un paiement incomplet peut encore être complété ensuite.
- Pour votre propre interface : `usePayment`. Pour un autre service : l'interface `PaymentProvider`.

## Dépendances

`react`, `@tanstack/react-query`, `i18next`, `react-i18next` et `dayjs`, en dépendances pairs.

## Licence

MIT
