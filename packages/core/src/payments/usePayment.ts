import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useOptionalBncConfig } from '../config';
import { defaultStorage, readStorage, writeStorage } from '../storage';
import {
  isPaymentFinal,
  PaymentError,
  type Payment,
  type PaymentErrorCode,
  type PaymentNetwork,
  type PaymentProvider,
} from './types';

export interface UsePaymentOptions {
  orderId: string | number;
  /** Suivi actif (ex. fenêtre ouverte) : reprend un paiement en cours, puis relit son état. */
  active: boolean;
  /** Défaut : `paymentProvider` de la configuration. */
  provider?: PaymentProvider;
  /** Paiement confirmé, pour l'affichage seulement : la livraison se décide sur le serveur. */
  onPaid?: (payment: Payment) => void;
  /** Délai entre deux lectures de l'état, en ms. Défaut : 4000. */
  pollInterval?: number;
}

interface Saved {
  attempt: string;
  network: PaymentNetwork;
  id?: string;
}

const newAttempt = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12).padEnd(10, '0')}`;

const errorCode = (error: unknown): PaymentErrorCode =>
  error instanceof PaymentError ? error.code : 'unavailable';

/** Paiement d'une commande : création, reprise après fermeture de l'app, suivi. Commun au web et au mobile. */
export function usePayment({
  orderId,
  active,
  provider: ownProvider,
  onPaid,
  pollInterval = 4000,
}: UsePaymentOptions) {
  const config = useOptionalBncConfig();
  const provider = ownProvider ?? config?.paymentProvider;
  if (!provider) {
    throw new Error('[bnc] Paiement : ajoutez `paymentProvider` à la configuration.');
  }
  const storage = useMemo(() => config?.storage ?? defaultStorage(), [config?.storage]);
  const order = String(orderId);
  const key = `bnc-payment:${order}`;

  const [state, setState] = useState<{ order: string; payment: Payment } | null>(null);
  // Un changement de commande ne doit jamais montrer le paiement de la précédente.
  const payment = state?.order === order ? state.payment : null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<PaymentErrorCode | null>(null);

  const current = useRef({ order, onPaid });
  useEffect(() => {
    current.current = { order, onPaid };
  });

  const load = useCallback((): Saved | null => {
    try {
      return JSON.parse(readStorage(storage, key) || 'null') as Saved | null;
    } catch {
      return null;
    }
  }, [storage, key]);
  const save = useCallback(
    (saved: Saved | null) => writeStorage(storage, key, saved ? JSON.stringify(saved) : ''),
    [storage, key],
  );

  const apply = useCallback(
    (next: Payment) => {
      if (isPaymentFinal(next.status)) save(null);
      if (current.current.order !== order) return;
      setState({ order, payment: next });
      if (next.status === 'paid') current.current.onPaid?.(next);
    },
    [order, save],
  );

  const start = useCallback(
    async (network: PaymentNetwork) => {
      const previous = load();
      // Réponse perdue : la même tentative rend le paiement déjà créé.
      const saved: Saved =
        previous && !previous.id && previous.network === network
          ? previous
          : { attempt: newAttempt(), network };
      save(saved);
      setBusy(true);
      setError(null);
      try {
        const created = await provider.createPayment({
          orderId: order,
          network,
          attempt: saved.attempt,
        });
        save({ ...saved, id: created.id });
        apply(created);
      } catch (cause) {
        const code = errorCode(cause);
        if (code !== 'unavailable') save(null);
        if (current.current.order === order) setError(code);
      } finally {
        setBusy(false);
      }
    },
    [provider, order, load, save, apply],
  );

  /** Abandonne le paiement affiché pour en choisir un autre. */
  const reset = useCallback(() => {
    save(null);
    setState(null);
    setError(null);
  }, [save]);

  const id = payment?.id;
  const final = payment ? isPaymentFinal(payment.status) : false;
  useEffect(() => {
    if (!active || final) return;
    const target = id ?? load()?.id;
    if (!target) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const poll = async () => {
      try {
        const next = await provider.getPayment(target);
        if (stopped) return;
        apply(next);
        if (isPaymentFinal(next.status)) return;
      } catch (cause) {
        if (stopped) return;
        if (errorCode(cause) === 'not_found') {
          save(null);
          setState(null);
          return;
        }
        // Coupure passagère : on relit au prochain tour.
      }
      timer = setTimeout(() => void poll(), pollInterval);
    };
    // Paiement repris : lecture immédiate. Paiement qui vient d'être créé : au prochain tour.
    timer = setTimeout(() => void poll(), id ? pollInterval : 0);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [active, final, id, provider, pollInterval, load, save, apply]);

  return { payment, busy, error, start, reset };
}
