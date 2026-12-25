import {
  formatUsdt,
  isPaymentFinal,
  usePayment,
  useT,
  type Payment,
  type PaymentNetwork,
  type PaymentProvider,
  type PaymentStatus,
} from '@bncui/core';
import { Alert, Button, Flex, Modal, Tag, Typography, type ButtonProps } from 'antd';
import { useState, type ReactNode } from 'react';

export interface PaymentButtonProps extends Omit<ButtonProps, 'onClick' | 'href' | 'loading'> {
  /** Commande à payer. Le montant vient de votre serveur. */
  orderId: string | number;
  /** Moyens proposés. Défaut : USDT (TRC20) et Bitcoin (Lightning). */
  networks?: PaymentNetwork[];
  /** Défaut : `paymentProvider` de la configuration. */
  provider?: PaymentProvider;
  /** Paiement confirmé, pour l'affichage seulement : livrez depuis le webhook de votre serveur. */
  onPaid?: (payment: Payment) => void;
  /** Libellé. Défaut : « Payer ». */
  children?: ReactNode;
}

const NETWORKS: PaymentNetwork[] = ['TRC20', 'LIGHTNING'];

const alertType = (status: PaymentStatus) =>
  status === 'paid'
    ? 'success'
    : status === 'underpaid'
      ? 'warning'
      : isPaymentFinal(status)
        ? 'error'
        : 'info';

/** Bouton de paiement : choix du moyen, page de paiement CoinnectivePay, suivi jusqu'à la confirmation. */
export function PaymentButton({
  orderId,
  networks = NETWORKS,
  provider,
  onPaid,
  children,
  ...button
}: PaymentButtonProps) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const { payment, busy, error, start, reset } = usePayment({
    orderId,
    active: open,
    provider,
    onPaid,
  });
  const final = payment ? isPaymentFinal(payment.status) : false;

  return (
    <>
      <Button type="primary" {...button} onClick={() => setOpen(true)}>
        {children ?? t('payment.pay')}
      </Button>
      <Modal
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        title={t('payment.title')}
        width={420}
      >
        <Flex vertical gap={16} style={{ paddingTop: 8 }}>
          {error ? <Alert type="error" showIcon title={t(`payment.errors.${error}`)} /> : null}
          {payment ? (
            <>
              <Flex vertical gap={4} align="center">
                <Typography.Title level={3} style={{ margin: 0 }}>
                  {formatUsdt(payment.amountUsdt)}
                </Typography.Title>
                <Typography.Text type="secondary">
                  {t(`payment.networks.${payment.network}`)}
                </Typography.Text>
                {payment.test ? <Tag color="orange">{t('payment.test')}</Tag> : null}
              </Flex>
              <div role="status">
                <Alert
                  type={alertType(payment.status)}
                  showIcon
                  title={t(`payment.status.${payment.status}`)}
                />
              </div>
              {payment.checkoutUrl && !final ? (
                <Button
                  type="primary"
                  size="large"
                  block
                  href={payment.checkoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t('payment.openPage')}
                </Button>
              ) : null}
              {payment.status === 'paid' ? (
                <Button block onClick={() => setOpen(false)}>
                  {t('common.close')}
                </Button>
              ) : final || payment.status === 'pending' ? (
                <Button block type={final ? 'default' : 'text'} onClick={reset}>
                  {t(final ? 'common.retry' : 'payment.change')}
                </Button>
              ) : null}
            </>
          ) : (
            <>
              <Typography.Text type="secondary">{t('payment.choose')}</Typography.Text>
              {networks.map((network) => (
                <Button
                  key={network}
                  size="large"
                  block
                  disabled={busy}
                  onClick={() => void start(network)}
                >
                  {t(`payment.networks.${network}`)}
                </Button>
              ))}
            </>
          )}
        </Flex>
      </Modal>
    </>
  );
}
