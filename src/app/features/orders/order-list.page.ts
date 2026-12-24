import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  EMPTY,
  Subject,
  switchMap,
  tap,
} from 'rxjs';
import { errorMessage } from '../../core/http/api-error';
import { Page } from '../../core/http/page';
import { MoneyPipe } from '../../shared/format/money.pipe';
import { RelativeTimePipe } from '../../shared/format/relative-time';
import { Icon } from '../../shared/icon/icon';
import { ORDER_STATUS } from '../../shared/labels/order-labels';
import { Pagination } from '../../shared/ui/pagination';
import { ORDER_PAGE_SIZE, OrdersApi } from './orders.api';
import { PAYMENT_LABEL, TRANSFER_LABEL } from './orders.labels';
import {
  OrderChannel,
  OrderFilter,
  OrderStatus,
  OrderSummary,
  PaymentMethod,
  TransferStatus,
} from './orders.models';

const STATUS_TABS: { value?: OrderStatus; label: string }[] = [
  { label: 'Toutes' },
  { value: 'PENDING_CONFIRMATION', label: 'À confirmer' },
  { value: 'CONFIRMED', label: 'Confirmées' },
  { value: 'SHIPPED', label: 'Expédiées' },
  { value: 'DELIVERED', label: 'Livrées' },
  { value: 'CANCELLED', label: 'Annulées' },
  { value: 'RETURNED', label: 'Retournées' },
];

@Component({
  selector: 'app-order-list-page',
  imports: [RouterLink, Icon, MoneyPipe, RelativeTimePipe, Pagination],
  templateUrl: './order-list.page.html',
  styleUrl: './order-list.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderListPage {
  private readonly api = inject(OrdersApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly tabs = STATUS_TABS;
  protected readonly status = ORDER_STATUS;
  protected readonly payment = PAYMENT_LABEL;
  protected readonly transfer = TRANSFER_LABEL;
  protected readonly payments = Object.entries(PAYMENT_LABEL) as [PaymentMethod, string][];
  protected readonly pageSize = ORDER_PAGE_SIZE;

  protected readonly filter = signal<OrderFilter>({});
  protected readonly result = signal<Page<OrderSummary> | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  private readonly reload$ = new Subject<void>();
  private readonly search$ = new Subject<string>();

  constructor() {
    this.reload$
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.error.set(null);
        }),
        switchMap(() =>
          this.api.list(this.filter()).pipe(
            catchError((err) => {
              this.error.set(errorMessage(err));
              this.loading.set(false);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((p) => {
        this.result.set(p);
        this.loading.set(false);
      });

    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((q) => {
      this.filter.set({
        status: (q.get('status') as OrderStatus) ?? undefined,
        channel: (q.get('channel') as OrderChannel) ?? undefined,
        paymentMethod: (q.get('paymentMethod') as PaymentMethod) ?? undefined,
        transferStatus: (q.get('transferStatus') as TransferStatus) ?? undefined,
        q: q.get('q') ?? undefined,
        from: q.get('from') ?? undefined,
        to: q.get('to') ?? undefined,
        unpaid: q.get('unpaid') === 'true',
        page: Number(q.get('page') ?? 0),
      });
      this.reload$.next();
    });

    this.search$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((v) => this.apply({ q: v.trim() || undefined }));
  }

  protected onSearch(e: Event): void {
    this.search$.next((e.target as HTMLInputElement).value);
  }

  protected setStatus(status?: OrderStatus): void {
    this.apply({ status });
  }

  protected onSelect(key: 'channel' | 'paymentMethod' | 'from' | 'to', e: Event): void {
    this.apply({ [key]: (e.target as HTMLInputElement | HTMLSelectElement).value || undefined });
  }

  protected toggleUnpaid(): void {
    this.apply({ unpaid: !this.filter().unpaid });
  }

  protected clearTransfer(): void {
    this.apply({ transferStatus: undefined });
  }

  protected clear(): void {
    this.navigate({});
  }

  protected goToPage(page: number): void {
    this.navigate({ ...this.filter(), page });
  }

  protected open(o: OrderSummary): void {
    this.router.navigate(['/orders', o.id]);
  }

  protected hasFilter(): boolean {
    const f = this.filter();
    return !!(
      f.status ||
      f.channel ||
      f.paymentMethod ||
      f.transferStatus ||
      f.q ||
      f.from ||
      f.to ||
      f.unpaid
    );
  }

  private apply(change: Partial<OrderFilter>): void {
    this.navigate({ ...this.filter(), ...change, page: 0 });
  }

  private navigate(f: OrderFilter): void {
    this.router.navigate([], {
      queryParams: {
        status: f.status ?? null,
        channel: f.channel ?? null,
        paymentMethod: f.paymentMethod ?? null,
        transferStatus: f.transferStatus ?? null,
        q: f.q || null,
        from: f.from ?? null,
        to: f.to ?? null,
        unpaid: f.unpaid || null,
        page: f.page ? f.page : null,
      },
      replaceUrl: true,
    });
  }
}
