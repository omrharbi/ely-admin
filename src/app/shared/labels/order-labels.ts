export type OrderStatus =
  'PENDING_CONFIRMATION' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'RETURNED';

export type StockStatus = 'IN_STOCK' | 'LIMITED' | 'OUT_OF_STOCK';

type Tone = 'ok' | 'warn' | 'danger' | 'neutral' | 'info';

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: Tone }> = {
  PENDING_CONFIRMATION: { label: 'À confirmer', tone: 'warn' },
  CONFIRMED: { label: 'Confirmée', tone: 'info' },
  SHIPPED: { label: 'Expédiée', tone: 'info' },
  DELIVERED: { label: 'Livrée', tone: 'ok' },
  CANCELLED: { label: 'Annulée', tone: 'neutral' },
  RETURNED: { label: 'Retournée', tone: 'danger' },
};

export const STOCK_STATUS: Record<StockStatus, { label: string; tone: Tone }> = {
  IN_STOCK: { label: 'En stock', tone: 'ok' },
  LIMITED: { label: 'Stock faible', tone: 'warn' },
  OUT_OF_STOCK: { label: 'Rupture', tone: 'danger' },
};
