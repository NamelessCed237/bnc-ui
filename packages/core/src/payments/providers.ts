import { PaymentError, type Payment, type PaymentErrorCode, type PaymentProvider } from './types';

export interface RestPaymentProviderOptions {
  /** Adresse des paiements sur votre serveur, ex. '/api/payments' (web) ou une URL complète (mobile). */
  url: string;
  /** En-têtes ajoutés à chaque requête (jeton d'authentification…). */
  headers?:
    Record<string, string> | (() => Record<string, string> | Promise<Record<string, string>>);
  credentials?: RequestCredentials;
  fetch?: typeof fetch;
}

/** Paiements par votre serveur : `POST {url}` et `GET {url}/{id}`, servis par `coinnective().handler()`. */
export function restPaymentProvider(options: RestPaymentProviderOptions): PaymentProvider {
  const url = options.url.replace(/\/+$/, '');
  async function call(path: string, body?: unknown): Promise<Payment> {
    const headers =
      typeof options.headers === 'function' ? await options.headers() : options.headers;
    const response = await (options.fetch ?? globalThis.fetch)(`${url}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
      credentials: options.credentials,
    }).catch((error: unknown) => {
      throw new PaymentError('unavailable', String(error));
    });
    const json = (await response.json().catch(() => null)) as
      (Payment & { error?: { code?: PaymentErrorCode } }) | null;
    if (!response.ok || !json) throw new PaymentError(json?.error?.code ?? 'unavailable');
    return json;
  }
  return {
    createPayment: (request) => call('', request),
    getPayment: (id) => call(`/${encodeURIComponent(id)}`),
  };
}

export interface DemoPaymentProviderOptions {
  /** Montant affiché. Défaut : '25.50'. */
  amountUsdt?: (orderId: string) => string;
  /** Durée de chaque étape (en attente, puis détecté), en ms. Défaut : 4000. */
  stepMs?: number;
}

/** Paiements SIMULÉS pour une démo ou un test : aucun argent, aucun serveur, toujours payés. */
export function demoPaymentProvider({
  amountUsdt = () => '25.50',
  stepMs = 4000,
}: DemoPaymentProviderOptions = {}): PaymentProvider {
  const payments = new Map<string, { payment: Payment; startedAt: number }>();
  const read = (id: string): Payment => {
    const entry = payments.get(id);
    if (!entry) throw new PaymentError('not_found');
    const steps = (Date.now() - entry.startedAt) / stepMs;
    return { ...entry.payment, status: steps < 1 ? 'pending' : steps < 2 ? 'detected' : 'paid' };
  };
  return {
    createPayment: async ({ orderId, network, attempt }) => {
      const id = `demo-${attempt}`;
      if (!payments.has(id)) {
        payments.set(id, {
          payment: { id, network, status: 'pending', amountUsdt: amountUsdt(orderId), test: true },
          startedAt: Date.now(),
        });
      }
      return read(id);
    },
    getPayment: async (id) => read(id),
  };
}
