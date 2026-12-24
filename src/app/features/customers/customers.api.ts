import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from '../../core/http/api-url';
import { Page } from '../../core/http/page';
import { CreditLine, Customer, CustomerCredit, CustomerRequest } from './customers.models';

export const CUSTOMER_PAGE_SIZE = 20;

export interface CreditOverview {
  totalBalanceCents: number;
  totalOverdueCents: number;
  customersWithBalance: number;
  customersOverdue: number;
  customers: Page<CreditLine>;
}

@Injectable({ providedIn: 'root' })
export class CustomersApi {
  private readonly http = inject(HttpClient);

  list(f: { q?: string; city?: string; page?: number }): Observable<Page<Customer>> {
    let params = new HttpParams().set('size', CUSTOMER_PAGE_SIZE).set('page', f.page ?? 0);
    if (f.q) params = params.set('q', f.q);
    if (f.city) params = params.set('city', f.city);
    return this.http.get<Page<Customer>>(apiUrl('/api/admin/customers'), { params });
  }

  get(id: string): Observable<Customer> {
    return this.http.get<Customer>(apiUrl(`/api/admin/customers/${id}`));
  }

  /** 404 when nobody has this phone yet. */
  byPhone(phone: string): Observable<Customer> {
    return this.http.get<Customer>(apiUrl('/api/admin/customers/by-phone'), { params: { phone } });
  }

  create(body: CustomerRequest): Observable<Customer> {
    return this.http.post<Customer>(apiUrl('/api/admin/customers'), body);
  }

  update(id: string, body: CustomerRequest): Observable<Customer> {
    return this.http.put<Customer>(apiUrl(`/api/admin/customers/${id}`), body);
  }

  credit(f: { q?: string; overdueOnly?: boolean; page?: number }): Observable<CreditOverview> {
    let params = new HttpParams().set('size', CUSTOMER_PAGE_SIZE).set('page', f.page ?? 0);
    if (f.q) params = params.set('q', f.q);
    if (f.overdueOnly) params = params.set('overdueOnly', true);
    return this.http.get<CreditOverview>(apiUrl('/api/admin/credit'), { params });
  }

  customerCredit(customerId: string): Observable<CustomerCredit> {
    return this.http.get<CustomerCredit>(apiUrl(`/api/admin/credit/${customerId}`));
  }
}
