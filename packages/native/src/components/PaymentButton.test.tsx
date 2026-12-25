import { memoryStorage, type Payment } from '@bncui/core';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Linking } from 'react-native';
import { describe, expect, it, vi } from 'vitest';
import { BncNativeApp } from '../BncNativeApp';
import { defineNativeConfig } from '../config';
import { PaymentButton } from './PaymentButton';

const pending: Payment = {
  id: 'lien',
  status: 'pending',
  network: 'LIGHTNING',
  amountUsdt: '10.000000',
  checkoutUrl: 'https://pay.test/pay/lien',
};

describe('PaymentButton mobile', () => {
  it('crée le paiement et ouvre la page de paiement', async () => {
    const openURL = vi.spyOn(Linking, 'openURL').mockResolvedValue();
    const createPayment = vi.fn(async () => pending);
    const config = defineNativeConfig({
      app: { name: 'Test' },
      storage: memoryStorage(),
      i18n: { defaultLocale: 'en' },
      paymentProvider: { createPayment, getPayment: async () => pending },
    });
    render(
      <BncNativeApp config={config}>
        <PaymentButton orderId="CMD-1" />
      </BncNativeApp>,
    );
    fireEvent.click(await screen.findByText('Pay'));
    fireEvent.click(await screen.findByText('Bitcoin (Lightning)'));
    expect(await screen.findByText('10 USDT')).toBeTruthy();
    expect(createPayment).toHaveBeenCalledWith(
      expect.objectContaining({ orderId: 'CMD-1', network: 'LIGHTNING' }),
    );
    fireEvent.click(screen.getByText('Open the payment page'));
    await waitFor(() => expect(openURL).toHaveBeenCalledWith(pending.checkoutUrl));
  });
});
