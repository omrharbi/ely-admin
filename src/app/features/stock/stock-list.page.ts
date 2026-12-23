import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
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
import { AuthService } from '../../core/auth/auth.service';
import { errorMessage } from '../../core/http/api-error';
import { Page } from '../../core/http/page';
import { Icon } from '../../shared/icon/icon';
import { STOCK_STATUS } from '../../shared/labels/order-labels';
import { Drawer } from '../../shared/ui/drawer';
import { Pagination } from '../../shared/ui/pagination';
import { StockApi, STOCK_PAGE_SIZE } from './stock.api';
import { Location, StockRow } from './stock.models';
import { StockAction, StockPanel } from './stock-panel';

interface Filter {
  q?: string;
  lowOnly?: boolean;
  locationId?: string;
  page?: number;
}

@Component({
  selector: 'app-stock-list-page',
  imports: [RouterLink, Icon, Pagination, Drawer, StockPanel],
  templateUrl: './stock-list.page.html',
  styleUrl: './stock-list.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StockListPage {
  private readonly api = inject(StockApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly auth = inject(AuthService);

  protected readonly statusLabel = STOCK_STATUS;
  protected readonly pageSize = STOCK_PAGE_SIZE;

  protected readonly locations = signal<Location[]>([]);
  protected readonly filter = signal<Filter>({});
  protected readonly result = signal<Page<StockRow> | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  /** The row opened in the drawer. */
  protected readonly selected = signal<{ row: StockRow; action: StockAction } | null>(null);

  private readonly search$ = new Subject<string>();
  private readonly reload$ = new Subject<void>();

  constructor() {
    this.api
      .locations()
      .pipe(takeUntilDestroyed())
      .subscribe({ next: (l) => this.locations.set(l) });

    // Subscribed before the query params below, which emit right away. Errors stay inside the
    // switchMap so a failed call does not stop later reloads.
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
        q: q.get('q') ?? undefined,
        lowOnly: q.get('lowOnly') === 'true',
        locationId: q.get('locationId') ?? undefined,
        page: Number(q.get('page') ?? 0),
      });
      this.reload$.next();
    });

    this.search$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((q) => this.apply({ q: q.trim() || undefined }));
  }

  protected onSearch(event: Event): void {
    this.search$.next((event.target as HTMLInputElement).value);
  }

  protected onLocation(event: Event): void {
    this.apply({ locationId: (event.target as HTMLSelectElement).value || undefined });
  }

  protected toggleLow(): void {
    this.apply({ lowOnly: !this.filter().lowOnly });
  }

  protected goToPage(page: number): void {
    this.navigate({ ...this.filter(), page });
  }

  protected clear(): void {
    this.navigate({});
  }

  protected open(row: StockRow, action: StockAction = 'entry'): void {
    this.selected.set({ row, action });
  }

  protected refresh(): void {
    this.reload$.next();
  }

  protected hasFilter(): boolean {
    const f = this.filter();
    return !!(f.q || f.lowOnly || f.locationId);
  }

  private apply(change: Partial<Filter>): void {
    this.navigate({ ...this.filter(), ...change, page: 0 });
  }

  private navigate(f: Filter): void {
    this.router.navigate([], {
      queryParams: {
        q: f.q || null,
        lowOnly: f.lowOnly || null,
        locationId: f.locationId ?? null,
        page: f.page ? f.page : null,
      },
      replaceUrl: true,
    });
  }
}
