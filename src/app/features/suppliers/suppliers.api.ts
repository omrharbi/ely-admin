import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from '../../core/http/api-url';
import { Page } from '../../core/http/page';

export interface Supplier {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  city: string | null;
  address: string | null;
  iceNumber: string | null;
  note: string | null;
  active: boolean;
  createdAt: string;
}

export type SupplierRequest = Omit<Supplier, 'id' | 'createdAt'>;

export const SUPPLIER_PAGE_SIZE = 20;

export const SUPPLIER_ERRORS: Record<string, string> = {
  SUPPLIER_NAME_TAKEN: 'Un fournisseur porte déjà ce nom.',
  INVALID_PHONE: 'Numéro marocain attendu (05, 06 ou 07).',
};

@Injectable({ providedIn: 'root' })
export class SuppliersApi {
  private readonly http = inject(HttpClient);

  list(f: { q?: string; active?: boolean; page?: number }): Observable<Page<Supplier>> {
    let params = new HttpParams()
      .set('size', SUPPLIER_PAGE_SIZE)
      .set('page', f.page ?? 0)
      .set('sort', 'name');
    if (f.q) params = params.set('q', f.q);
    if (f.active != null) params = params.set('active', f.active);
    return this.http.get<Page<Supplier>>(apiUrl('/api/admin/suppliers'), { params });
  }

  create(body: SupplierRequest): Observable<Supplier> {
    return this.http.post<Supplier>(apiUrl('/api/admin/suppliers'), body);
  }

  update(id: string, body: SupplierRequest): Observable<Supplier> {
    return this.http.put<Supplier>(apiUrl(`/api/admin/suppliers/${id}`), body);
  }
}
