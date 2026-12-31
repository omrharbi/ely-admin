import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, Subject, switchMap, tap } from 'rxjs';
import { errorMessage } from '../../core/http/api-error';
import { downloadBlob } from '../../shared/format/download-blob';
import { formatCents, formatCount, formatMargin } from '../../shared/format/money';
import { MoneyPipe } from '../../shared/format/money.pipe';
import { Icon } from '../../shared/icon/icon';
import { ToastService } from '../../shared/ui/toast.service';
import { StockApi } from '../stock/stock.api';
import { Location } from '../stock/stock.models';
import {
  RankingRow,
  STATS_ERRORS,
  StatsApi,
  StatsPeriod,
  StatsQuery,
  StatsReport,
} from './stats.api';
import { isoDay, periodFor, Preset, PRESETS, presetRange } from './stats-dates';
import { SalesChart } from './sales-chart';

/** ADMIN: sales, profit and rankings over a period, and the Excel export of the same sales. */
@Component({
  selector: 'app-stats-page',
  imports: [Icon, MoneyPipe, SalesChart],
  templateUrl: './stats.page.html',
  styleUrl: './stats.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatsPage {
  private readonly api = inject(StatsApi);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly presets = PRESETS;
  protected readonly preset = signal<Preset>('month');
  protected readonly query = signal<StatsQuery>(presetRange('month'));
  protected readonly locations = signal<Location[]>([]);
  protected readonly report = signal<StatsReport | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly exporting = signal(false);
  protected readonly exportingPdf = signal(false);
  protected readonly today = isoDay(new Date());

  protected readonly cards = computed(() => {
    const s = this.report()?.summary;
    if (!s) return [];
    const margin = formatMargin(s.profitCents, s.revenueCents);
    return [
      {
        label: "Chiffre d'affaires TTC",
        value: formatCents(s.revenueCents),
        unit: 'MAD',
        hint: `${formatCount(s.salesCount)} vente${s.salesCount > 1 ? 's' : ''}`,
      },
      {
        label: 'Bénéfice',
        value: formatCents(s.profitCents),
        unit: 'MAD',
        hint: margin ? `Marge ${margin}` : '—',
      },
      {
        label: 'Panier moyen',
        value: formatCents(s.averageBasketCents),
        unit: 'MAD',
        hint: `${formatCount(s.unitsSold)} articles vendus`,
      },
      {
        label: 'Remises accordées',
        value: formatCents(s.discountCents),
        unit: 'MAD',
        hint: `Livraison facturée ${formatCents(s.deliveryFeeCents)}`,
      },
    ];
  });

  protected readonly rankings = computed(() => {
    const r = this.report();
    if (!r) return [];
    return [
      { title: 'Articles les plus vendus', rows: r.topProducts, unit: true },
      { title: 'Catégories', rows: r.topCategories, unit: true },
      { title: 'Fournisseurs', rows: r.topSuppliers, unit: true },
      { title: 'Vendeurs', rows: r.topSellers, unit: false },
    ];
  });

  private readonly load$ = new Subject<void>();

  constructor() {
    inject(StockApi)
      .locations()
      .pipe(takeUntilDestroyed())
      .subscribe((l) => this.locations.set(l));

    this.load$
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.error.set(null);
        }),
        switchMap(() =>
          this.api.report(this.query()).pipe(
            catchError((err) => {
              this.error.set(errorMessage(err, STATS_ERRORS));
              this.loading.set(false);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((r) => {
        this.report.set(r);
        this.loading.set(false);
      });
    this.load$.next();
  }

  protected setPreset(p: Preset): void {
    this.preset.set(p);
    if (p !== 'custom') {
      this.query.update((q) => ({ ...presetRange(p), locationId: q.locationId }));
      this.load$.next();
    }
  }

  protected onDate(key: 'from' | 'to', e: Event): void {
    const value = (e.target as HTMLInputElement).value;
    if (!value) return;
    this.query.update((q) => {
      const next = { ...q, [key]: value };
      return { ...next, period: periodFor(next.from, next.to) };
    });
    this.load$.next();
  }

  protected setPeriod(period: StatsPeriod): void {
    this.query.update((q) => ({ ...q, period }));
    this.load$.next();
  }

  protected onLocation(e: Event): void {
    const locationId = (e.target as HTMLSelectElement).value || undefined;
    this.query.update((q) => ({ ...q, locationId }));
    this.load$.next();
  }

  protected share(row: RankingRow, rows: RankingRow[]): number {
    const max = Math.max(...rows.map((r) => r.revenueCents), 1);
    return (row.revenueCents / max) * 100;
  }

  protected export(): void {
    const q = this.query();
    this.exporting.set(true);
    downloadBlob(
      this.api.export(q),
      `ventes-${q.from}-au-${q.to}.xlsx`,
      (err) => {
        this.exporting.set(false);
        this.toast.error(errorMessage(err, STATS_ERRORS));
      },
      () => {
        this.exporting.set(false);
        this.toast.ok('Fichier Excel téléchargé');
      },
    );
  }

  protected exportPdf(): void {
    const q = this.query();
    this.exportingPdf.set(true);
    downloadBlob(
      this.api.reportPdf(q),
      `rapport-ventes-${q.from}-au-${q.to}.pdf`,
      (err) => {
        this.exportingPdf.set(false);
        this.toast.error(errorMessage(err, STATS_ERRORS));
      },
      () => {
        this.exportingPdf.set(false);
        this.toast.ok('Rapport PDF téléchargé');
      },
    );
  }
}
