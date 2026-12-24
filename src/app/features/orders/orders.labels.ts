import { OrderStatus, PaymentMethod, TransferStatus } from './orders.models';

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  COD: 'Paiement à la livraison',
  TRANSFER: 'Virement',
  WHATSAPP: 'WhatsApp',
  CASH: 'Espèces',
  CARD: 'Carte',
  CHEQUE: 'Chèque',
};

/** Ways money is received in the shop (counter sale, later payment). */
export const SHOP_PAYMENTS: PaymentMethod[] = ['CASH', 'CARD', 'TRANSFER', 'CHEQUE'];

export const TRANSFER_LABEL: Record<
  TransferStatus,
  { label: string; tone: 'warn' | 'ok' | 'danger' | 'neutral' }
> = {
  WAITING_RECEIPT: { label: 'Reçu attendu', tone: 'neutral' },
  RECEIPT_SENT: { label: 'Reçu à vérifier', tone: 'warn' },
  VALIDATED: { label: 'Virement validé', tone: 'ok' },
  REJECTED: { label: 'Reçu refusé', tone: 'danger' },
};

/** Button text for moving an order to a status. */
export const STATUS_ACTION: Record<OrderStatus, string> = {
  PENDING_CONFIRMATION: 'Remettre à confirmer',
  CONFIRMED: 'Confirmer la commande',
  SHIPPED: 'Marquer expédiée',
  DELIVERED: 'Marquer livrée',
  CANCELLED: 'Annuler la commande',
  RETURNED: 'Marquer retournée',
};

/** Confirmation after the change. */
export const STATUS_DONE: Record<OrderStatus, string> = {
  PENDING_CONFIRMATION: 'Commande remise à confirmer',
  CONFIRMED: 'Commande confirmée',
  SHIPPED: 'Commande expédiée',
  DELIVERED: 'Commande livrée, facture créée',
  CANCELLED: 'Commande annulée, stock libéré',
  RETURNED: 'Commande retournée, stock remis en rayon',
};

export const ORDER_ERRORS: Record<string, string> = {
  INVALID_STATUS_CHANGE: "Ce changement de statut n'est pas possible depuis le statut actuel.",
  TRANSFER_NOT_VALIDATED: "Vérifiez et validez le reçu de virement avant d'expédier.",
  CREDIT_ONLY_WHEN_DELIVERED: 'Le paiement partiel et l’échéance se saisissent à la livraison.',
  PAYMENT_TOO_HIGH: 'Le montant dépasse le reste à payer.',
  ORDER_NOT_DELIVERED: 'Un paiement ne peut être ajouté qu’à une vente livrée.',
  PAYMENT_METHOD_NOT_ALLOWED: 'Au magasin : espèces, carte, virement ou chèque.',
  PAYMENT_METHOD_UNAVAILABLE: 'Ce mode de paiement est désactivé dans les paramètres.',
  DISCOUNT_TOO_HIGH: 'La remise dépasse le total des articles.',
  ICE_REQUIRED: "Une facture société nécessite l'ICE (15 chiffres).",
  INVALID_DUE_DATE: "L'échéance ne peut pas être dans le passé.",
  PRICE_OVERRIDE_FORBIDDEN: 'Seul un administrateur peut changer un prix ou accorder une remise.',
  DUPLICATE_PRODUCT_LINE: 'Le même article apparaît deux fois : regroupez les quantités.',
  PRODUCT_UNAVAILABLE: "Un article n'est plus en vente.",
  OUT_OF_STOCK: 'Stock insuffisant dans ce garage pour un des articles.',
  NO_RECEIPT_TO_CHECK: 'Aucun reçu à vérifier pour cette commande.',
  NOT_A_TRANSFER: "Cette commande n'est pas payée par virement.",
  INVOICE_NOT_AVAILABLE: 'La facture est créée quand la commande est livrée.',
  LOCATION_UNAVAILABLE: 'Ce garage est désactivé.',
};
