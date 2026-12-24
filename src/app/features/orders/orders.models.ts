import { OrderStatus } from '../../shared/labels/order-labels';

export type { OrderStatus };
export type OrderChannel = 'WEB' | 'SHOP';
export type PaymentMethod = 'COD' | 'TRANSFER' | 'WHATSAPP' | 'CASH' | 'CARD' | 'CHEQUE';
export type TransferStatus = 'WAITING_RECEIPT' | 'RECEIPT_SENT' | 'VALIDATED' | 'REJECTED';
export type BuyerType = 'PERSON' | 'COMPANY';

export interface OrderSummary {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  channel: OrderChannel;
  paymentMethod: PaymentMethod;
  customerId: string;
  customerName: string;
  customerPhone: string;
  deliveryCity: string | null;
  locationId: string | null;
  locationName: string | null;
  itemCount: number;
  totalCents: number;
  balanceCents: number;
  dueDate: string | null;
  transferStatus: TransferStatus | null;
  invoiceNumber: string | null;
  sellerId: string | null;
  sellerName: string | null;
  createdAt: string;
}

export interface OrderFilter {
  status?: OrderStatus;
  channel?: OrderChannel;
  paymentMethod?: PaymentMethod;
  transferStatus?: TransferStatus;
  q?: string;
  from?: string;
  to?: string;
  unpaid?: boolean;
  customerId?: string;
  page?: number;
}

export interface Customer {
  id: string;
  fullName: string;
  phone: string;
  whatsappNumber: string | null;
  email: string | null;
  city: string | null;
  address: string | null;
  note: string | null;
  createdAt?: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
  unitCostCents: number | null;
  vatRate: number;
}

export interface VatLine {
  rate: number;
  htCents: number;
  vatCents: number;
  ttcCents: number;
}

export interface Payment {
  id: string;
  amountCents: number;
  method: PaymentMethod;
  note: string | null;
  paidAt: string;
  createdByName: string | null;
}

export interface HistoryLine {
  status: OrderStatus;
  note: string | null;
  changedBy: string | null;
  changedAt: string;
}

export interface OrderDetail {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  nextStatuses: OrderStatus[];
  channel: OrderChannel;
  paymentMethod: PaymentMethod;
  customer: Customer;
  locationId: string | null;
  locationName: string | null;
  deliveryCity: string | null;
  deliveryAddress: string | null;
  customerNote: string | null;
  trackingNumber: string | null;
  items: OrderItem[];
  itemsTotalCents: number;
  discountCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  totalHtCents: number;
  totalVatCents: number;
  vat: VatLine[];
  buyerType: BuyerType | null;
  buyerCin: string | null;
  buyerIce: string | null;
  invoiceNumber: string | null;
  invoicedAt: string | null;
  sellerName: string | null;
  /** ADMIN only. */
  profitCents: number | null;
  paidCents: number;
  balanceCents: number;
  dueDate: string | null;
  payments: Payment[];
  transferStatus: TransferStatus | null;
  transferNote: string | null;
  transferCheckedAt: string | null;
  receiptCount: number;
  history: HistoryLine[];
  createdAt: string;
  updatedAt: string;
}

export interface ChangeStatusRequest {
  status: OrderStatus;
  note: string | null;
  trackingNumber: string | null;
  paidCents: number | null;
  dueDate: string | null;
}

export interface PaymentRequest {
  amountCents: number;
  method: PaymentMethod;
  note: string | null;
}

/** POST /api/admin/orders — counter sale (deliveredNow) or phone order. */
export interface NewOrderRequest {
  customer: {
    fullName: string;
    phone: string;
    email: string | null;
    city: string;
    address: string | null;
  };
  items: { productId: string; quantity: number; unitPriceCents: number | null }[];
  paymentMethod: PaymentMethod;
  deliveredNow: boolean;
  chargeDelivery: boolean;
  note: string | null;
  locationId: string | null;
  discountCents: number | null;
  buyer: { type: BuyerType; cin: string | null; ice: string | null } | null;
  paidNowCents: number | null;
  dueDate: string | null;
}
