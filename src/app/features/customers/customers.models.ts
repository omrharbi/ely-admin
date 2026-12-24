import { Customer, Payment } from '../orders/orders.models';

export type { Customer };

export interface CustomerRequest {
  fullName: string;
  phone: string;
  email: string | null;
  city: string;
  address: string | null;
  note: string | null;
}

/** A customer who owes money (GET /credit). */
export interface CreditLine {
  customerId: string;
  fullName: string;
  phone: string;
  city: string | null;
  unpaidOrders: number;
  balanceCents: number;
  overdueCents: number;
  oldestDueDate: string | null;
  daysLate: number;
}

export interface UnpaidOrder {
  orderId: string;
  orderNumber: string;
  invoiceNumber: string | null;
  invoicedAt: string | null;
  totalCents: number;
  paidCents: number;
  balanceCents: number;
  dueDate: string | null;
  daysLate: number;
}

/** GET /credit/{customerId}: one customer's account. */
export interface CustomerCredit {
  customer: Customer;
  balanceCents: number;
  overdueCents: number;
  unpaidOrders: UnpaidOrder[];
  lastPayments: Payment[];
}
