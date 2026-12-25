import { PaymentError, type Payment, type PaymentProvider } from '@bncui/core';
import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithBnc } from '../test-utils/render';
import { PaymentButton } from './PaymentButton';

const pending: Payment = {
  id: 'lien',
  status: 'pending',
  network: 'TRC20',
  amountUsdt: '25.505600',
  checkoutUrl: 'https://pay.test/pay/lien',
};
const KEY = 'bnc-payment:7';
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

function setup() {
  const provider = {
    createPayment: vi.fn<PaymentProvider['createPayment']>(async () => pending),
    getPayment: vi.fn<PaymentProvider['getPayment']>(async () => pending),
  };
  const onPaid = vi.fn();
  const view = renderWithBnc(<PaymentButton orderId={7} provider={provider} onPaid={onPaid} />);
  fireEvent.click(screen.getByRole('button', { name: 'Pay' }));
  return { provider, onPaid, view };
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

describe('PaymentButton', () => {
  it('crée le paiement, montre le montant exact et suit jusqu’à la confirmation', async () => {
    const { provider, onPaid } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'USDT (TRC20)' }));
    await wait(0);
    expect(screen.getByText('25.5056 USDT')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Open the payment page' }).getAttribute('href')).toBe(
      pending.checkoutUrl,
    );
    provider.getPayment.mockRejectedValueOnce(new PaymentError('unavailable'));
    await wait(4000);
    provider.getPayment.mockResolvedValue({ ...pending, status: 'paid' });
    await wait(4000);
    expect(screen.getByText('Payment confirmed. Thank you!')).toBeTruthy();
    expect(onPaid).toHaveBeenCalledTimes(1);
    const reads = provider.getPayment.mock.calls.length;
    await wait(20_000);
    expect(provider.getPayment).toHaveBeenCalledTimes(reads);
    expect(localStorage.getItem(KEY)).toBeFalsy();
  });

  it('reprend le paiement en cours après un rechargement', async () => {
    localStorage.setItem(KEY, '{"attempt":"tentative-1","network":"TRC20","id":"lien"}');
    const { provider } = setup();
    await wait(0);
    expect(screen.getByText('Waiting for your payment.')).toBeTruthy();
    expect(provider.createPayment).not.toHaveBeenCalled();
  });

  it('renvoie la même tentative après une coupure', async () => {
    const { provider } = setup();
    provider.createPayment.mockRejectedValueOnce(new PaymentError('unavailable'));
    fireEvent.click(screen.getByRole('button', { name: 'USDT (TRC20)' }));
    await wait(0);
    expect(screen.getByText(/not responding/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'USDT (TRC20)' }));
    await wait(0);
    const [first, second] = provider.createPayment.mock.calls;
    expect(second![0].attempt).toBe(first![0].attempt);
  });
});
