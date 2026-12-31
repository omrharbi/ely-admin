import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from '../../core/http/api-url';
import { Page } from '../../core/http/page';
import {
  ChangeStatusRequest,
  NewOrderRequest,
  OrderDetail,
  OrderFilter,
  OrderSummary,
  PaymentRequest,
} from './orders.models';

export const ORDER_PAGE_SIZE = 20;

@Injectable({ providedIn: 'root' })
export class OrdersApi {
  private readonly http = inject(HttpClient);

  list(f: OrderFilter): Observable<Page<OrderSummary>> {
    let params = new HttpParams().set('size', ORDER_PAGE_SIZE).set('page', f.page ?? 0);
    for (const key of [
      'status',
      'channel',
      'paymentMethod',
      'transferStatus',
      'q',
      'from',
      'to',
    ] as const) {
      const v = f[key];
      if (v) params = params.set(key, v);
    }
    if (f.unpaid) params = params.set('unpaid', true);
    return this.http.get<Page<OrderSummary>>(apiUrl('/api/admin/orders'), { params });
  }

  get(id: string): Observable<OrderDetail> {
    return this.http.get<OrderDetail>(apiUrl(`/api/admin/orders/${id}`));
  }

  create(body: NewOrderRequest): Observable<OrderDetail> {
    return this.http.post<OrderDetail>(apiUrl('/api/admin/orders'), body);
  }

  changeStatus(id: string, body: ChangeStatusRequest): Observable<OrderDetail> {
    return this.http.post<OrderDetail>(apiUrl(`/api/admin/orders/${id}/status`), body);
  }

  /** ADMIN: a payment typed by mistake; the amount is owed again. */
  deletePayment(id: string, paymentId: string): Observable<OrderDetail> {
    return this.http.delete<OrderDetail>(apiUrl(`/api/admin/orders/${id}/payments/${paymentId}`));
  }

  addPayment(id: string, body: PaymentRequest): Observable<OrderDetail> {
    return this.http.post<OrderDetail>(apiUrl(`/api/admin/orders/${id}/payments`), body);
  }

  validateTransfer(id: string): Observable<OrderDetail> {
    return this.http.post<OrderDetail>(apiUrl(`/api/admin/orders/${id}/transfer/validate`), {});
  }

  rejectTransfer(id: string, reason: string): Observable<OrderDetail> {
    return this.http.post<OrderDetail>(apiUrl(`/api/admin/orders/${id}/transfer/reject`), {
      reason,
    });
  }

  /** Invoice PDF / transfer receipt: fetched with the token, then shown from memory. */
  invoice(id: string): Observable<Blob> {
    return this.http.get(apiUrl(`/api/admin/orders/${id}/invoice.pdf`), { responseType: 'blob' });
  }

  receipt(id: string): Observable<Blob> {
    return this.http.get(apiUrl(`/api/admin/orders/${id}/receipt`), { responseType: 'blob' });
  }
}
