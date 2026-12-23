import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from '../../core/http/api-url';
import { Page } from '../../core/http/page';
import {
  JournalFilter,
  JournalLine,
  Location,
  LocationRequest,
  ProductMovement,
  ProductStock,
  StockRow,
} from './stock.models';

export const STOCK_PAGE_SIZE = 20;
export const JOURNAL_PAGE_SIZE = 50;

export interface JournalPage {
  movements: Page<JournalLine>;
  totalMovements: number;
  unitsIn: number;
  unitsOut: number;
}

@Injectable({ providedIn: 'root' })
export class StockApi {
  private readonly http = inject(HttpClient);

  list(f: {
    q?: string;
    lowOnly?: boolean;
    locationId?: string;
    page?: number;
  }): Observable<Page<StockRow>> {
    let params = new HttpParams().set('size', STOCK_PAGE_SIZE).set('page', f.page ?? 0);
    if (f.q) params = params.set('q', f.q);
    if (f.lowOnly) params = params.set('lowOnly', true);
    if (f.locationId) params = params.set('locationId', f.locationId);
    return this.http.get<Page<StockRow>>(apiUrl('/api/admin/stock'), { params });
  }

  product(productId: string): Observable<ProductStock> {
    return this.http.get<ProductStock>(apiUrl(`/api/admin/stock/${productId}`));
  }

  productMovements(productId: string, size = 10): Observable<Page<ProductMovement>> {
    return this.http.get<Page<ProductMovement>>(apiUrl(`/api/admin/stock/${productId}/movements`), {
      params: { size },
    });
  }

  addEntry(
    productId: string,
    body: { quantity: number; note: string | null; locationId: string },
  ): Observable<StockRow> {
    return this.http.post<StockRow>(apiUrl(`/api/admin/stock/${productId}/entries`), body);
  }

  adjust(
    productId: string,
    body: { countedQuantity: number; note: string; locationId: string },
  ): Observable<StockRow> {
    return this.http.post<StockRow>(apiUrl(`/api/admin/stock/${productId}/adjustments`), body);
  }

  setThreshold(
    productId: string,
    body: { lowStockThreshold: number; locationId: string },
  ): Observable<StockRow> {
    return this.http.put<StockRow>(apiUrl(`/api/admin/stock/${productId}/threshold`), body);
  }

  transfer(
    productId: string,
    body: { fromLocationId: string; toLocationId: string; quantity: number; note: string | null },
  ): Observable<ProductStock> {
    return this.http.post<ProductStock>(apiUrl(`/api/admin/stock/${productId}/transfers`), body);
  }

  journal(f: JournalFilter): Observable<JournalPage> {
    let params = new HttpParams().set('size', JOURNAL_PAGE_SIZE).set('page', f.page ?? 0);
    for (const key of ['type', 'locationId', 'productId', 'from', 'to', 'q'] as const) {
      const value = f[key];
      if (value) params = params.set(key, value);
    }
    return this.http.get<JournalPage>(apiUrl('/api/admin/stock/movements'), { params });
  }

  locations(includeInactive = false): Observable<Location[]> {
    return this.http.get<Location[]>(apiUrl('/api/admin/locations'), {
      params: { includeInactive },
    });
  }

  createLocation(body: LocationRequest): Observable<Location> {
    return this.http.post<Location>(apiUrl('/api/admin/locations'), body);
  }

  updateLocation(id: string, body: LocationRequest): Observable<Location> {
    return this.http.put<Location>(apiUrl(`/api/admin/locations/${id}`), body);
  }

  makeDefault(id: string): Observable<Location> {
    return this.http.post<Location>(apiUrl(`/api/admin/locations/${id}/default`), {});
  }
}
