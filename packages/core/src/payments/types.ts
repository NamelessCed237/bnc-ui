/** Moyens de paiement : USDT sur TRON, ou Bitcoin par Lightning. */
export type PaymentNetwork = 'TRC20' | 'LIGHTNING';

/**
 * - `detected` : transaction visible, pas encore confirmée : ne rien livrer.
 * - `paid` : confirmé.
 * - `underpaid` : montant insuffisant, le client peut compléter avant l'expiration.
 */
export type PaymentStatus =
  'pending' | 'detected' | 'paid' | 'underpaid' | 'wrongNetwork' | 'expired' | 'failed';

export interface Payment {
  id: string;
  status: PaymentStatus;
  network: PaymentNetwork;
  /** Montant en USDT, chaîne décimale. */
  amountUsdt: string;
  /** Page où le client paie. Absente d'un paiement simulé. */
  checkoutUrl?: string;
  /** Paiement sans argent réel (réseau de test ou simulation). */
  test?: boolean;
}

export interface CreatePaymentRequest {
  /** Commande à payer. Le montant n'est jamais envoyé : c'est le serveur qui le connaît. */
  orderId: string;
  network: PaymentNetwork;
  /** Identifiant de la tentative : la même, renvoyée après une coupure, ne crée pas de doublon. */
  attempt: string;
}

/** Accès de l'app aux paiements. L'app parle à votre serveur, jamais directement au service. */
export interface PaymentProvider {
  createPayment: (request: CreatePaymentRequest) => Promise<Payment>;
  getPayment: (id: string) => Promise<Payment>;
}

export type PaymentErrorCode =
  /** Commande inconnue, déjà payée ou interdite à cet utilisateur. */
  | 'not_payable'
  /** Moyen de paiement fermé pour le moment. */
  | 'network_closed'
  /** La tentative a déjà servi pour un autre montant. */
  | 'conflict'
  | 'not_found'
  | 'invalid_request'
  | 'unavailable';

export class PaymentError extends Error {
  constructor(
    readonly code: PaymentErrorCode,
    message: string = code,
  ) {
    super(message);
    this.name = 'PaymentError';
  }
}

/** true si le statut ne changera plus. */
export function isPaymentFinal(status: PaymentStatus): boolean {
  return status !== 'pending' && status !== 'detected' && status !== 'underpaid';
}

/** Montant exact, sans zéros inutiles : jamais arrondi, le client doit envoyer cette somme. */
export function formatUsdt(amount: string): string {
  return `${amount.includes('.') ? amount.replace(/\.?0+$/, '') : amount} USDT`;
}
