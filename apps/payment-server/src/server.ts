// Serveur d'essai des paiements CoinnectivePay. Commandes en mémoire, aucune connexion :
// il n'écoute que sur cette machine et ne doit pas être mis en ligne.
import { randomBytes } from 'node:crypto';
import { createServer, type IncomingMessage } from 'node:http';
import { coinnective } from '@bncui/core/server/coinnective';

const env = process.env;
const port = Number(env.PORT || 4010);
const apiKey = env.COINNECTIVE_API_KEY;
const apiUrl = (env.COINNECTIVE_API_URL || 'http://localhost:8000/api/v1').replace(/\/+$/, '');
const amountFcfa = Number(env.ORDER_AMOUNT_FCFA || 1000);
const localApi = /^http:\/\/(localhost|127\.0\.0\.1)(:|\/)/.test(apiUrl);

if (!apiKey) {
  console.error('Clé absente : renseignez COINNECTIVE_API_KEY dans apps/payment-server/.env');
  process.exit(1);
}

/** paymentId → commande, et commandes payées. Une vraie app les garde dans sa base. */
const payments = new Map<string, string>();
const paid = new Set<string>();

const payment = coinnective({
  apiKey,
  // Sans secret, un secret au hasard : tous les webhooks sont refusés, le suivi suffit en local.
  webhookSecret: env.COINNECTIVE_WEBHOOK_SECRET || randomBytes(32).toString('hex'),
  apiUrl,
  checkoutUrl: env.COINNECTIVE_CHECKOUT_URL || 'http://localhost:3001',
  allowTest: env.COINNECTIVE_ALLOW_TEST === 'oui',
}).handler({
  getOrder: (orderId) =>
    paid.has(orderId) ? null : { amountFcfa, description: `Commande d'essai ${orderId}` },
  onCreated: ({ orderId, paymentId, linkId, amountUsdt, network }) => {
    payments.set(paymentId, orderId);
    console.log(`Paiement créé : ${orderId}, ${amountUsdt} USDT, ${network}`);
    if (localApi && network === 'LIGHTNING') {
      console.log(`  Régler avec du faux argent : http://localhost:${port}/regler/${linkId}`);
    }
  },
  onPaid: ({ paymentId }) => {
    const orderId = payments.get(paymentId);
    if (!orderId || paid.has(orderId)) return;
    paid.add(orderId);
    console.log(`PAYÉ : ${orderId}. C'est ici qu'une vraie app livre la commande.`);
  },
  onFailed: ({ paymentId, reason }) =>
    console.log(`Échec : ${payments.get(paymentId) ?? paymentId} (${reason})`),
});

/** Règle une facture du nœud Lightning simulé de CoinnectivePay. */
async function settle(linkId: string): Promise<Response> {
  const link = await fetch(`${apiUrl}/checkout/${encodeURIComponent(linkId)}`);
  const { lnPaymentHash } = (await link.json()) as { lnPaymentHash?: string };
  if (!lnPaymentHash)
    return new Response('Aucune facture Lightning pour ce lien.', { status: 404 });
  const result = await fetch(`${apiUrl}/lightning/simulate/${lnPaymentHash}/settle`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  return new Response(
    result.ok
      ? 'Facture réglée avec du faux argent. Revenez à la démo : le paiement va se confirmer.'
      : `Refusé par CoinnectivePay (${result.status}) : ${await result.text()}`,
    { status: result.ok ? 200 : 502, headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
}

async function route(request: Request): Promise<Response> {
  const { pathname } = new URL(request.url);
  if (pathname === '/api/payments' || pathname.startsWith('/api/payments/')) {
    return payment(request);
  }
  if (localApi && request.method === 'GET' && pathname.startsWith('/regler/')) {
    return settle(decodeURIComponent(pathname.slice('/regler/'.length)));
  }
  return new Response('Introuvable', { status: 404 });
}

async function toRequest(message: IncomingMessage): Promise<Request> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of message as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > 100_000) throw new Error('Requête trop grande');
    chunks.push(chunk);
  }
  const headers = new Headers();
  for (const [name, value] of Object.entries(message.headers)) {
    if (value !== undefined) headers.set(name, String(value));
  }
  return new Request(`http://localhost:${port}${message.url ?? '/'}`, {
    method: message.method,
    headers,
    // Corps brut : la signature des webhooks en dépend.
    body: chunks.length ? Buffer.concat(chunks) : undefined,
  });
}

/** Dit tout de suite si la clé marche, plutôt qu'au premier paiement. */
async function checkKey() {
  const response = await fetch(`${apiUrl}/payment-links`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  }).catch(() => null);
  if (!response) console.error(`CoinnectivePay injoignable : ${apiUrl}`);
  else if (response.ok) console.log('Clé acceptée par CoinnectivePay.');
  else console.error(`Clé refusée par CoinnectivePay (HTTP ${response.status}).`);
}

createServer((message, reply) => {
  void toRequest(message)
    .then(route)
    .catch((error: unknown) => {
      console.error(error);
      return new Response('Erreur', { status: 500 });
    })
    .then(async (response) => {
      response.headers.forEach((value, name) => reply.setHeader(name, value));
      reply.writeHead(response.status).end(Buffer.from(await response.arrayBuffer()));
    });
}).listen(port, '127.0.0.1', () => {
  console.log(`Serveur d'essai : http://localhost:${port}/api/payments`);
  void checkKey();
});
