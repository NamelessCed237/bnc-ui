import {
  formatUsdt,
  isPaymentFinal,
  usePayment,
  useT,
  type Payment,
  type PaymentNetwork,
  type PaymentProvider,
} from '@bncui/core';
import { useState } from 'react';
import { Linking, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Button, Dialog, HelperText, Portal, Text, useTheme } from 'react-native-paper';

export interface PaymentButtonProps {
  /** Commande à payer. Le montant vient de votre serveur. */
  orderId: string | number;
  /** Moyens proposés. Défaut : USDT (TRC20) et Bitcoin (Lightning). */
  networks?: PaymentNetwork[];
  /** Défaut : `paymentProvider` de la configuration. */
  provider?: PaymentProvider;
  /** Paiement confirmé, pour l'affichage seulement : livrez depuis le webhook de votre serveur. */
  onPaid?: (payment: Payment) => void;
  /** Libellé. Défaut : « Payer ». */
  children?: string;
  /** Nom d'icône Material Community Icons. */
  icon?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

const NETWORKS: PaymentNetwork[] = ['TRC20', 'LIGHTNING'];

/** Bouton de paiement : choix du moyen, page de paiement CoinnectivePay, suivi jusqu'à la confirmation. */
export function PaymentButton({
  orderId,
  networks = NETWORKS,
  provider,
  onPaid,
  children,
  icon,
  disabled,
  style,
}: PaymentButtonProps) {
  const t = useT();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [linkFailed, setLinkFailed] = useState(false);
  const { payment, busy, error, start, reset } = usePayment({
    orderId,
    active: open,
    provider,
    onPaid,
  });
  const final = payment ? isPaymentFinal(payment.status) : false;
  const muted = { color: colors.onSurfaceVariant };

  const openPage = (url: string) => {
    setLinkFailed(false);
    Linking.openURL(url).catch(() => setLinkFailed(true));
  };

  return (
    <>
      <Button
        mode="contained"
        icon={icon}
        disabled={disabled}
        style={style}
        onPress={() => setOpen(true)}
      >
        {children ?? t('payment.pay')}
      </Button>
      <Portal>
        <Dialog visible={open} onDismiss={() => setOpen(false)} style={styles.dialog}>
          <Dialog.Title>{t('payment.title')}</Dialog.Title>
          <Dialog.Content style={styles.content}>
            {error ? (
              <HelperText type="error" padding="none">
                {t(`payment.errors.${error}`)}
              </HelperText>
            ) : null}
            {payment ? (
              <>
                <View style={styles.amount}>
                  <Text variant="headlineSmall">{formatUsdt(payment.amountUsdt)}</Text>
                  <Text variant="bodyMedium" style={muted}>
                    {t(`payment.networks.${payment.network}`)}
                  </Text>
                  {payment.test ? <Text variant="labelMedium">{t('payment.test')}</Text> : null}
                </View>
                <Text
                  variant="bodyMedium"
                  accessibilityLiveRegion="polite"
                  style={[
                    styles.status,
                    final && payment.status !== 'paid'
                      ? { backgroundColor: colors.errorContainer, color: colors.onErrorContainer }
                      : {
                          backgroundColor: colors.secondaryContainer,
                          color: colors.onSecondaryContainer,
                        },
                  ]}
                >
                  {t(`payment.status.${payment.status}`)}
                </Text>
                {payment.checkoutUrl && !final ? (
                  <Button mode="contained" onPress={() => openPage(payment.checkoutUrl!)}>
                    {t('payment.openPage')}
                  </Button>
                ) : null}
                {linkFailed ? (
                  <HelperText type="error" padding="none">
                    {t('payment.openFailed')}
                  </HelperText>
                ) : null}
                {payment.status === 'pending' || (final && payment.status !== 'paid') ? (
                  <Button mode={final ? 'outlined' : 'text'} onPress={reset}>
                    {t(final ? 'common.retry' : 'payment.change')}
                  </Button>
                ) : null}
              </>
            ) : (
              <>
                <Text variant="bodyMedium" style={muted}>
                  {t('payment.choose')}
                </Text>
                {networks.map((network) => (
                  <Button
                    key={network}
                    mode="outlined"
                    disabled={busy}
                    onPress={() => void start(network)}
                  >
                    {t(`payment.networks.${network}`)}
                  </Button>
                ))}
              </>
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setOpen(false)}>{t('common.close')}</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}

const styles = StyleSheet.create({
  dialog: { width: '90%', maxWidth: 420, alignSelf: 'center' },
  content: { gap: 12 },
  amount: { alignItems: 'center', gap: 4 },
  status: { padding: 12, borderRadius: 12, overflow: 'hidden' },
});
