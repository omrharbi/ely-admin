import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from '../../core/http/api-url';

export type StatsPeriod = 'DAY' | 'WEEK' | 'MONTH' | 'YEAR';

export interface StatsSummary {
  salesCount: number;
  revenueCents: number;
  discountCents: number;
  deliveryFeeCents: number;
  costCents: number;
  profitCents: number;
  averageBasketCents: number;
  unitsSold: number;
  linesWithoutCost: number;
}

export interface StatsPoint {
  start: string;
  salesCount: number;
  revenueCents: number;
  profitCents: number;
}

export interface RankingRow {
  id: string | null;
  name: string;
  units: number;
  salesCount: number;
  revenueCents: number;
  profitCents: number;
}

export interface StatsReport {
  from: string;
  to: string;
  locationId: string | null;
  period: StatsPeriod;
  summary: StatsSummary;
  series: StatsPoint[];
  topProducts: RankingRow[];
  topCategories: RankingRow[];
  topSuppliers: RankingRow[];
  topSellers: RankingRow[];
}

export interface StatsQuery {
  from: string;
  to: string;
  period: StatsPeriod;
  locationId?: string;
}

export const STATS_ERRORS: Record<string, string> = {
  INVALID_PERIOD: 'La date de début doit être avant la date de fin.',
  EXPORT_TOO_BIG: 'Trop de ventes pour un seul fichier : réduisez la période.',
};

@Injectable({ providedIn: 'root' })
export class StatsApi {
  private readonly http = inject(HttpClient);

  report(q: StatsQuery): Observable<StatsReport> {
    return this.http.get<StatsReport>(apiUrl('/api/admin/stats'), {
      params: params(q).set('period', q.period).set('top', 10),
    });
  }

  /** Excel workbook (sales, lines, VAT) for the same dates and garage. */
  export(q: StatsQuery): Observable<Blob> {
    return this.http.get(apiUrl('/api/admin/exports/sales.xlsx'), {
      params: params(q),
      responseType: 'blob',
    });
  }

  /** Printable PDF report (totals, breakdowns, best sellers, list of sales), same dates and garage. */
  reportPdf(q: StatsQuery): Observable<Blob> {
    return this.http.get(apiUrl('/api/admin/exports/sales-report.pdf'), {
      params: params(q),
      responseType: 'blob',
    });
  }
}

function params(q: StatsQuery): HttpParams {
  let p = new HttpParams().set('from', q.from).set('to', q.to);
  if (q.locationId) p = p.set('locationId', q.locationId);
  return p;
}
