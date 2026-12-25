# Serveur d'essai des paiements

Relie les démos à CoinnectivePay par `@bncui/core/server/coinnective`. Commandes en mémoire, sans
connexion : pour essayer sur sa machine, jamais en ligne.

1. Lancez CoinnectivePay (`backend` sur le port 8000, `frontend` sur le port 3001).
2. Dans son tableau de bord, rubrique API & Webhooks, créez une clé avec `payment:create` et `payment:read`.
3. Copiez `.env.example` vers `.env` et mettez-y la clé.
4. À la racine du dépôt :

```bash
pnpm --filter @bncui/core --filter @bncui/ui build
pnpm --filter payment-server start
VITE_PAYMENTS_URL=/payments-api pnpm --filter playground dev
```

Dans la démo, page « Composants resource », bouton « Payer », puis Bitcoin (Lightning). Le serveur
affiche un lien `/regler/…` qui règle la facture avec du faux argent, si CoinnectivePay tourne avec
`LIGHTNING_PROVIDER=fake`. La démo passe à « Paiement confirmé » et le serveur affiche `PAYÉ`.

- Une commande payée n'est plus payable avant le redémarrage du serveur.
- Les webhooks exigent une adresse `https` : pour les essayer, passez par un tunnel vers
  `/api/payments/webhook` et renseignez `COINNECTIVE_WEBHOOK_SECRET`.
