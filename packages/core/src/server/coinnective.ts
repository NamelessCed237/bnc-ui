// À importer sur le SERVEUR uniquement : ce module utilise la clé API de CoinnectivePay.
// Il ne dépend que des API web standard (fetch, Request, Response, crypto.subtle) :
// Node 20+, Hono, Next.js, Bun, Deno, Cloudflare Workers.
import {
  PaymentError,
  type CreatePaymentRequest,
  type Payment,
  type PaymentErrorCode,
  type PaymentNetwork,
  type PaymentStatus,
} from '../payments/types';

export interface CoinnectiveOptions {
  /** Clé API avec les portées `payment:create` et `payment:read`. */
  apiKey: string;
  /** Secret affiché à la création du webhook. */
  webhookSecret: string;
  /** Défaut : l'API de production. */
  apiUrl?: string;
  /** Défaut : la page de paiement de production. */
  checkoutUrl?: string;
  /** Accepte les réseaux de test (faux argent). Jamais en production. Défaut : false. */
  allowTest?: boolean;
  /** Validité d'un paiement, en minutes. Défaut : 60. */
  expiresInMinutes?: number;
  fetch?: typeof fetch;
}

/** Montant d'une commande, lu dans VOTRE base : en USDT, ou en FCFA converti au cours du moment. */
export type PayableOrder = { description?: string } & (
  { amountUsdt: string; amountFcfa?: undefined } | { amountFcfa: number; amountUsdt?: undefined }
);

export interface CoinnectiveCreated {
  orderId: string;
  /** Identifiant repris par les webhooks : à enregistrer avec la commande. */
  paymentId: string;
  /** Identifiant du lien (`Payment.id` côté app). */
  linkId: string;
  amountUsdt: string;
  network: PaymentNetwork;
}

export interface CoinnectiveHandlerOptions {
  /** Commande à payer, ou null si elle est inconnue, déjà payée ou interdite à l'auteur de la requête. */
  getOrder: (
    orderId: string,
    request: Request,
  ) => Promise<PayableOrder | null> | PayableOrder | null;
  /** Enregistrez ici `paymentId` avec la commande : c'est le seul lien avec `onPaid`. */
  onCreated: (created: CoinnectiveCreated) => Promise<void> | void;
  /**
   * Paiement confirmé : retrouvez la commande par `paymentId` et livrez-la.
   * Peut être appelé plusieurs fois pour un même paiement, et pour un paiement
   * d'une autre application du même compte marchand : ignorez-le alors.
   */
  onPaid: (event: { paymentId: string }) => Promise<void> | void;
  /** Échec (montant, réseau, délai). Un paiement incomplet peut encore être complété puis confirmé. */
  onFailed?: (event: { paymentId: string; reason: string }) => Promise<void> | void;
}

export interface CoinnectiveEvent {
  type: string;
  data: Record<string, unknown>;
}

interface ApiPayment {
  id: string;
  status: string;
  network: PaymentNetwork;
  chainEnv?: string;
}
interface ApiLink {
  id: string;
  amountUsdt: string | number;
}

const STATUSES: Record<string, PaymentStatus> = {
  PENDING: 'pending',
  DETECTED: 'detected',
  CONFIRMED: 'paid',
  UNDERPAID: 'underpaid',
  WRONG_NETWORK: 'wrongNetwork',
  EXPIRED: 'expired',
  FAILED: 'failed',
};

const HTTP_STATUS: Record<PaymentErrorCode, number> = {
  invalid_request: 400,
  not_payable: 404,
  not_found: 404,
  conflict: 409,
  network_closed: 503,
  unavailable: 503,
};

const encoder = new TextEncoder();

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(message)));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Comparaison en temps constant. */
function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

/** Client CoinnectivePay pour votre serveur. */
export function coinnective(options: CoinnectiveOptions) {
  if (!options.apiKey || !options.webhookSecret) {
    throw new Error('[bnc] CoinnectivePay : `apiKey` et `webhookSecret` sont obligatoires.');
  }
  const trim = (url: string) => url.replace(/\/+$/, '');
  const apiUrl = trim(options.apiUrl ?? 'https://api.coinnective-pay.bncstack.com/api/v1');
  const page = trim(options.checkoutUrl ?? 'https://coinnective-pay.bncstack.com');

  async function call<T>(path: string, body?: unknown, idempotencyKey?: string): Promise<T> {
    const response = await (options.fetch ?? globalThis.fetch)(`${apiUrl}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: `Bearer ${options.apiKey}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(10_000),
    }).catch((error: unknown) => {
      throw new PaymentError('unavailable', `CoinnectivePay injoignable : ${String(error)}`);
    });
    if (response.ok) return (await response.json()) as T;
    const failure = (await response.json().catch(() => null)) as {
      error?: { code?: string; message?: string; requestId?: string };
    } | null;
    const code = failure?.error?.code;
    throw new PaymentError(
      code === 'INBOUND_NETWORK_CLOSED'
        ? 'network_closed'
        : code === 'CONFLICT'
          ? 'conflict'
          : code === 'NOT_FOUND'
            ? 'not_found'
            : 'unavailable',
      `CoinnectivePay ${response.status} ${code ?? ''} : ${failure?.error?.message ?? ''} (requestId ${failure?.error?.requestId ?? 'inconnu'})`,
    );
  }

  function toPayment(link: ApiLink, payment: ApiPayment): Payment {
    const test = payment.chainEnv !== 'mainnet';
    if (test && !options.allowTest) {
      throw new PaymentError(
        'unavailable',
        `CoinnectivePay répond sur un réseau de test (${payment.chainEnv ?? 'inconnu'}) : refusé sans \`allowTest\`.`,
      );
    }
    return {
      id: link.id,
      status: STATUSES[payment.status] ?? 'pending',
      network: payment.network,
      amountUsdt: String(link.amountUsdt),
      checkoutUrl: `${page}/pay/${encodeURIComponent(link.id)}`,
      ...(test ? { test } : {}),
    };
  }

  /** Convertit des FCFA en USDT au cours du moment, arrondi au centime supérieur. */
  async function fcfaToUsdt(amountFcfa: number): Promise<string> {
    if (!(amountFcfa > 0 && Number.isFinite(amountFcfa))) {
      throw new PaymentError('invalid_request', 'Montant en FCFA invalide.');
    }
    const rate = Number((await call<{ rate: string }>('/rates/usdt-xof')).rate);
    // Un cours absurde donnerait une commande presque gratuite.
    if (!(rate > 300 && rate < 1500)) {
      throw new PaymentError('unavailable', `Cours USDT/FCFA refusé : ${rate}`);
    }
    return (Math.ceil((amountFcfa / rate) * 100) / 100).toFixed(2);
  }

  async function createPayment(input: {
    /** Votre référence, 64 caractères au plus. */
    reference: string;
    amountUsdt: string;
    network?: PaymentNetwork;
    description?: string;
    /** La même clé, avec le même contenu, rend le paiement déjà créé. */
    idempotencyKey: string;
  }): Promise<{ payment: Payment; paymentId: string }> {
    const created = await call<{ link: ApiLink; payment: ApiPayment }>(
      '/payment-links',
      {
        reference: input.reference,
        amountUsdt: input.amountUsdt,
        network: input.network ?? 'TRC20',
        description: input.description?.slice(0, 280),
        expiresInMinutes: options.expiresInMinutes ?? 60,
      },
      input.idempotencyKey,
    );
    return {
      payment: toPayment(created.link, created.payment),
      paymentId: created.payment.id,
    };
  }

  async function getPayment(linkId: string): Promise<{ payment: Payment; paymentId: string }> {
    const link = await call<ApiLink & { payment: ApiPayment | null }>(
      `/payment-links/${encodeURIComponent(linkId)}`,
    );
    if (!link.payment) throw new PaymentError('not_found');
    return { payment: toPayment(link, link.payment), paymentId: link.payment.id };
  }

  /** Événement d'un webhook, ou null si sa signature est fausse ou date de plus de 5 minutes. */
  async function verifyWebhook(
    rawBody: string,
    headers: Headers,
  ): Promise<CoinnectiveEvent | null> {
    const timestamp = headers.get('X-Coinnective-Timestamp') ?? '';
    const signatures = headers.get('X-Coinnective-Signature') ?? '';
    if (!/^\d{1,12}$/.test(timestamp)) return null;
    if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return null;
    const expected = `sha256=${await hmacHex(options.webhookSecret, `${timestamp}.${rawBody}`)}`;
    // Deux signatures pendant le renouvellement du secret.
    if (!signatures.split(',').some((signature) => sameText(signature.trim(), expected))) {
      return null;
    }
    try {
      return JSON.parse(rawBody) as CoinnectiveEvent;
    } catch {
      return null;
    }
  }

  /**
   * Les trois routes attendues par `restPaymentProvider`, à monter sous une même adresse :
   * `POST /payments`, `GET /payments/:id` et `POST /payments/webhook` (à déclarer chez CoinnectivePay).
   */
  function handler(hooks: CoinnectiveHandlerOptions) {
    async function webhook(request: Request) {
      const event = await verifyWebhook(await request.text(), request.headers);
      if (!event) return json({ error: { code: 'invalid_signature' } }, 401);
      const paymentId = event.data?.paymentId;
      if (typeof paymentId === 'string') {
        if (event.type === 'payment.confirmed') await hooks.onPaid({ paymentId });
        if (event.type === 'payment.failed') {
          await hooks.onFailed?.({ paymentId, reason: String(event.data.reason ?? 'UNKNOWN') });
        }
      }
      return json({ ok: true });
    }

    async function create(request: Request) {
      const body = (await request.json().catch(() => null)) as Partial<CreatePaymentRequest> | null;
      const { orderId, network, attempt } = body ?? {};
      if (
        typeof orderId !== 'string' ||
        orderId.length < 1 ||
        orderId.length > 64 ||
        (network !== 'TRC20' && network !== 'LIGHTNING') ||
        typeof attempt !== 'string' ||
        !/^[\w-]{8,64}$/.test(attempt)
      ) {
        throw new PaymentError('invalid_request');
      }
      const order = await hooks.getOrder(orderId, request);
      if (!order) throw new PaymentError('not_payable');
      const amountUsdt = order.amountUsdt ?? (await fcfaToUsdt(order.amountFcfa as number));
      const { payment, paymentId } = await createPayment({
        reference: orderId,
        amountUsdt,
        network,
        description: order.description,
        idempotencyKey: `${orderId}:${attempt}`,
      });
      // Avant de répondre : le client ne doit pas pouvoir payer une commande non reliée.
      await hooks.onCreated({ orderId, paymentId, linkId: payment.id, amountUsdt, network });
      return json(payment, 201);
    }

    async function read(id: string) {
      const { payment, paymentId } = await getPayment(id);
      // Secours si le webhook n'est pas arrivé.
      if (payment.status === 'paid') await hooks.onPaid({ paymentId });
      return json(payment);
    }

    return async (request: Request): Promise<Response> => {
      const last = new URL(request.url).pathname.replace(/\/+$/, '').split('/').pop() ?? '';
      try {
        if (request.method === 'POST') {
          return last === 'webhook' ? await webhook(request) : await create(request);
        }
        if (request.method === 'GET') return await read(decodeURIComponent(last));
        return json({ error: { code: 'invalid_request' } }, 405);
      } catch (error) {
        const code = error instanceof PaymentError ? error.code : 'unavailable';
        if (code === 'unavailable') console.error('[bnc] Paiement', error);
        // Une erreur de vos fonctions donne 500 : CoinnectivePay renverra le webhook.
        return json({ error: { code } }, error instanceof PaymentError ? HTTP_STATUS[code] : 500);
      }
    };
  }

  return { createPayment, getPayment, fcfaToUsdt, verifyWebhook, handler };
}
