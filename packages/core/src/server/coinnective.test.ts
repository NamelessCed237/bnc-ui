import { createHmac } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { coinnective, type CoinnectiveHandlerOptions } from './coinnective';

const SECRET = 'whsec';
const BASE = 'https://shop.test/api/payments';
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

function setup(
  api: (path: string, init: RequestInit) => Response,
  { allowTest, ...hooks }: Partial<CoinnectiveHandlerOptions> & { allowTest?: boolean } = {},
) {
  const calls: { path: string; init: RequestInit }[] = [];
  const client = coinnective({
    apiKey: 'cle',
    webhookSecret: SECRET,
    apiUrl: 'https://api.test/api/v1/',
    checkoutUrl: 'https://pay.test',
    allowTest,
    fetch: (async (url: string, init: RequestInit) => {
      const path = url.replace('https://api.test/api/v1', '');
      calls.push({ path, init });
      return api(path, init);
    }) as typeof fetch,
  });
  const all = {
    getOrder: vi.fn(() => ({ amountUsdt: '25.50' })),
    onCreated: vi.fn(),
    onPaid: vi.fn(),
    onFailed: vi.fn(),
    ...hooks,
  };
  return { handle: client.handler(all), hooks: all, calls };
}
const created = (chainEnv = 'mainnet') => ({
  link: { id: 'lien', reference: 'CMD-1', status: 'ACTIVE', amountUsdt: '25.5' },
  payment: { id: 'pay', status: 'PENDING', network: 'TRC20', chainEnv, expectedAmount: '25.5' },
});
const post = (body: unknown) => new Request(BASE, { method: 'POST', body: JSON.stringify(body) });
const order = { orderId: 'CMD-1', network: 'TRC20', attempt: 'tentative-1' };

function hook(event: unknown, { secret = SECRET, age = 0, prefix = '' } = {}) {
  const body = JSON.stringify(event);
  const timestamp = String(Math.floor(Date.now() / 1000) - age);
  const signature = createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
  return new Request(`${BASE}/webhook`, {
    method: 'POST',
    body,
    headers: {
      'X-Coinnective-Timestamp': timestamp,
      'X-Coinnective-Signature': `${prefix}sha256=${signature}`,
    },
  });
}
const confirmed = { type: 'payment.confirmed', data: { paymentId: 'pay' } };

afterEach(() => vi.restoreAllMocks());

describe('CoinnectivePay, création', () => {
  it('prend le montant du serveur et ignore celui de la requête', async () => {
    const { handle, hooks, calls } = setup(() => reply(created(), 201));
    const response = await handle(post({ ...order, amountUsdt: '0.01' }));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({
      id: 'lien',
      status: 'pending',
      network: 'TRC20',
      amountUsdt: '25.5',
      checkoutUrl: 'https://pay.test/pay/lien',
    });
    expect(calls[0]!.path).toBe('/payment-links');
    expect(calls[0]!.init.headers).toMatchObject({
      Authorization: 'Bearer cle',
      'Idempotency-Key': 'CMD-1:tentative-1',
    });
    expect(JSON.parse(String(calls[0]!.init.body))).toEqual({
      reference: 'CMD-1',
      amountUsdt: '25.50',
      network: 'TRC20',
      expiresInMinutes: 60,
    });
    expect(hooks.onCreated).toHaveBeenCalledWith(
      expect.objectContaining({ orderId: 'CMD-1', paymentId: 'pay', linkId: 'lien' }),
    );
  });

  it('refuse une commande inconnue ou une requête mal formée sans appeler le service', async () => {
    const { handle, calls } = setup(() => reply(created()), { getOrder: () => null });
    expect((await handle(post(order))).status).toBe(404);
    expect((await handle(post({ ...order, network: 'ETH' }))).status).toBe(400);
    expect((await handle(post({ ...order, orderId: 'x'.repeat(65) }))).status).toBe(400);
    expect(calls).toHaveLength(0);
  });

  it('convertit les FCFA au centime supérieur et refuse un cours absurde', async () => {
    let rate = '600';
    const { handle, calls } = setup(
      (path) => (path === '/rates/usdt-xof' ? reply({ rate }) : reply(created(), 201)),
      { getOrder: () => ({ amountFcfa: 10_000 }) },
    );
    await handle(post(order));
    expect(JSON.parse(String(calls[1]!.init.body)).amountUsdt).toBe('16.67');
    rate = '60000';
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect((await handle(post(order))).status).toBe(503);
    expect(calls).toHaveLength(3);
  });

  it('refuse le faux argent, sauf avec allowTest', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const real = setup(() => reply(created('nile'), 201));
    expect((await real.handle(post(order))).status).toBe(503);
    expect(real.hooks.onCreated).not.toHaveBeenCalled();
    const test = setup(() => reply(created('nile'), 201), { allowTest: true });
    expect(await (await test.handle(post(order))).json()).toMatchObject({ test: true });
  });

  it('traduit les erreurs du service sans en montrer le détail', async () => {
    const { handle } = setup(() =>
      reply({ error: { code: 'INBOUND_NETWORK_CLOSED', message: 'interne' } }, 409),
    );
    const response = await handle(post(order));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: { code: 'network_closed' } });
  });
});

describe('CoinnectivePay, suivi', () => {
  it('ne signale un paiement que confirmé', async () => {
    let status = 'DETECTED';
    const { handle, hooks } = setup(() => {
      const { link, payment } = created();
      return reply({ ...link, payment: { ...payment, status } });
    });
    const read = async () => (await (await handle(new Request(`${BASE}/lien`))).json()).status;
    expect(await read()).toBe('detected');
    expect(hooks.onPaid).not.toHaveBeenCalled();
    status = 'CONFIRMED';
    expect(await read()).toBe('paid');
    expect(hooks.onPaid).toHaveBeenCalledWith({ paymentId: 'pay' });
  });
});

describe('CoinnectivePay, webhook', () => {
  it('accepte une signature valide, y compris pendant le renouvellement du secret', async () => {
    const { handle, hooks } = setup(() => reply({}));
    expect((await handle(hook(confirmed))).status).toBe(200);
    expect((await handle(hook(confirmed, { prefix: 'sha256=ancienne, ' }))).status).toBe(200);
    expect(hooks.onPaid).toHaveBeenCalledTimes(2);
  });

  it('refuse une signature fausse, absente ou trop ancienne', async () => {
    const { handle, hooks } = setup(() => reply({}));
    expect((await handle(hook(confirmed, { secret: 'autre' }))).status).toBe(401);
    expect((await handle(hook(confirmed, { age: 301 }))).status).toBe(401);
    const bare = new Request(`${BASE}/webhook`, {
      method: 'POST',
      body: JSON.stringify(confirmed),
    });
    expect((await handle(bare)).status).toBe(401);
    expect(hooks.onPaid).not.toHaveBeenCalled();
  });

  it("répond 500 si l'enregistrement échoue, pour que l'événement soit renvoyé", async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { handle } = setup(() => reply({}), {
      onPaid: () => {
        throw new Error('base indisponible');
      },
    });
    expect((await handle(hook(confirmed))).status).toBe(500);
  });
});
