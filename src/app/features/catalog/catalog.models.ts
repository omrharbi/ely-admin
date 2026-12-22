export type ProductType = 'TIRE' | 'OIL' | 'PART';
export type Season = 'SUMMER' | 'WINTER' | 'ALL_SEASON';

export interface TireSpec {
  widthMm: number;
  aspectRatio: number;
  rimDiameterInch: number;
  loadIndex: number | null;
  speedRating: string | null;
  season: Season | null;
  reinforced: boolean | null;
  runflat: boolean | null;
  fuelEfficiencyClass: string | null;
  wetGripClass: string | null;
  noiseDb: number | null;
  /** "205/55 R16 91V", built by the backend. */
  sizeLabel?: string | null;
}

export interface Photo {
  id: string;
  url: string;
  displayOrder: number;
}

export interface Ref {
  id: string;
  name: string;
}

/** GET /api/admin/products(/:id). Purchase fields are null for a SELLER. */
export interface Product {
  id: string;
  type: ProductType;
  brand: string;
  model: string | null;
  name: string;
  urlSlug: string;
  description: string | null;
  salePriceCents: number;
  purchasePriceCents: number | null;
  active: boolean;
  tireSpec: TireSpec | null;
  photos: Photo[];
  createdAt: string;
  updatedAt: string;
  reference: string | null;
  category: Ref | null;
  supplier: Ref | null;
  purchaseVatRate: number | null;
  purchasePriceTtcCents: number | null;
  saleVatRate: number;
}

/** Body of POST / PUT /api/admin/products. */
export interface ProductRequest {
  type: ProductType;
  brand: string;
  model: string | null;
  name: string | null;
  description: string | null;
  salePriceCents: number;
  purchasePriceCents: number | null;
  active: boolean;
  tireSpec: TireSpec | null;
  reference: string | null;
  categoryId: string | null;
  supplierId: string | null;
  purchaseVatRate: number | null;
  saleVatRate: number;
}

export interface ProductFilter {
  q?: string;
  type?: ProductType;
  active?: boolean;
  categoryId?: string;
  page?: number;
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  productCount: number;
  activeProductCount: number;
}

export interface CategoryRequest {
  name: string;
  description: string | null;
}
