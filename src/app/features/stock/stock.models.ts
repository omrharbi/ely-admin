import { StockStatus } from '../../shared/labels/order-labels';

export type MovementType =
  'ENTRY' | 'ADJUSTMENT' | 'SALE' | 'RETURN' | 'TRANSFER_OUT' | 'TRANSFER_IN';

/** One product in one garage. available = on hand − reserved by open orders. */
export interface StockRow {
  productId: string;
  productName: string;
  brand: string;
  productType: string;
  productActive: boolean;
  locationId: string;
  locationName: string;
  quantityOnHand: number;
  quantityReserved: number;
  available: number;
  lowStockThreshold: number;
  status: StockStatus;
}

/** GET /stock/{productId}: totals + one line per garage. */
export interface ProductStock {
  productId: string;
  productName: string;
  brand: string;
  productType: string;
  productActive: boolean;
  quantityOnHand: number;
  quantityReserved: number;
  available: number;
  status: StockStatus;
  locations: StockRow[];
}

/** Movement of one product (quantity is signed: + in, − out). */
export interface ProductMovement {
  id: string;
  quantity: number;
  movementType: MovementType;
  note: string | null;
  orderId: string | null;
  createdBy: string | null;
  createdAt: string;
  locationId: string;
  locationName: string;
  balanceAfter: number | null;
}

/** Line of the journal (every product). */
export interface JournalLine {
  id: string;
  createdAt: string;
  movementType: MovementType;
  quantity: number;
  balanceAfter: number | null;
  productId: string;
  productName: string;
  productReference: string | null;
  locationId: string;
  locationName: string;
  note: string | null;
  orderId: string | null;
  createdBy: string | null;
  createdByName: string | null;
}

export interface JournalFilter {
  type?: MovementType;
  locationId?: string;
  productId?: string;
  from?: string;
  to?: string;
  q?: string;
  page?: number;
}

export interface Location {
  id: string;
  name: string;
  city: string | null;
  address: string | null;
  active: boolean;
  isDefault: boolean;
  productCount: number;
  unitsOnHand: number;
  createdAt: string;
}

export interface LocationRequest {
  name: string;
  city: string | null;
  address: string | null;
  active: boolean;
}
