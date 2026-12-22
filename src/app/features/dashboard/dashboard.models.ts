import { Page } from '../../core/http/page';
import { OrderStatus, StockStatus } from '../../shared/labels/order-labels';

/** Totals of one period (amounts in cents, TTC). */
export interface StatsSummary {
  salesCount: number;
  revenueCents: number;
  profitCents: number;
  averageBasketCents: number;
  unitsSold: number;
}

/** GET /api/admin/stats/overview (ADMIN). */
export interface StatsOverview {
  today: string;
  todaySales: StatsSummary;
  thisWeek: StatsSummary;
  thisMonth: StatsSummary;
  thisYear: StatsSummary;
}

export interface LocationOption {
  id: string;
  name: string;
  active: boolean;
  isDefault: boolean;
}

export interface StockLine {
  productId: string;
  productName: string;
  brand: string | null;
  locationId: string;
  locationName: string;
  available: number;
  lowStockThreshold: number;
  status: StockStatus;
}

export interface OrderLine {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  channel: 'WEB' | 'SHOP';
  customerName: string;
  totalCents: number;
  balanceCents: number;
  createdAt: string;
}

/** GET /api/admin/credit (page size 1: only the totals are used). */
export interface CreditTotals {
  totalBalanceCents: number;
  totalOverdueCents: number;
  customersWithBalance: number;
  customersOverdue: number;
}

export interface ToDoCounts {
  toConfirm: number;
  transfersToCheck: number;
}

export type { Page };
