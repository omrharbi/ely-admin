import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable } from 'rxjs';
import { apiUrl } from '../../core/http/api-url';
import {
  CreditTotals,
  LocationOption,
  OrderLine,
  Page,
  StatsOverview,
  StockLine,
  ToDoCounts,
} from './dashboard.models';

type Params = Record<string, string | number | boolean>;

/** Backend calls of the dashboard. locationId undefined = all garages. */
@Injectable({ providedIn: 'root' })
export class DashboardApi {
  private readonly http = inject(HttpClient);

  locations(): Observable<LocationOption[]> {
    return this.http
      .get<LocationOption[]>(apiUrl('/api/admin/locations'))
      .pipe(map((list) => list.filter((l) => l.active)));
  }

  overview(locationId?: string): Observable<StatsOverview> {
    return this.http.get<StatsOverview>(apiUrl('/api/admin/stats/overview'), {
      params: withLocation({}, locationId),
    });
  }

  lowStock(locationId?: string, size = 6): Observable<Page<StockLine>> {
    return this.http.get<Page<StockLine>>(apiUrl('/api/admin/stock'), {
      params: withLocation({ lowOnly: true, size }, locationId),
    });
  }

  recentOrders(locationId?: string, size = 6): Observable<Page<OrderLine>> {
    return this.http.get<Page<OrderLine>>(apiUrl('/api/admin/orders'), {
      params: withLocation({ size }, locationId),
    });
  }

  toDo(): Observable<ToDoCounts> {
    return forkJoin({
      toConfirm: this.countOrders({ status: 'PENDING_CONFIRMATION' }),
      transfersToCheck: this.countOrders({ transferStatus: 'RECEIPT_SENT' }),
    });
  }

  credit(): Observable<CreditTotals> {
    return this.http.get<CreditTotals>(apiUrl('/api/admin/credit'), { params: { size: 1 } });
  }

  private countOrders(params: Params): Observable<number> {
    return this.http
      .get<Page<unknown>>(apiUrl('/api/admin/orders'), { params: { ...params, size: 1 } })
      .pipe(map((p) => p.totalElements));
  }
}

function withLocation(params: Params, locationId?: string): Params {
  return locationId ? { ...params, locationId } : params;
}
