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
import { formatCount } from '../../shared/format/money';
import { Pagination } from '../../shared/ui/pagination';
import { JOURNAL_PAGE_SIZE, JournalPage, StockApi } from './stock.api';
import { MOVEMENT_LABEL, MOVEMENT_TYPES, signed } from './stock.labels';
import { JournalFilter, Location, MovementType } from './stock.models';

const DATE_TIME = new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** Journal of every stock movement, filterable; filters live in the URL. */
@Component({
  selector: 'app-movements-page',
  imports: [RouterLink, Pagination],
  templateUrl: './movements.page.html',
  styleUrl: './movements.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MovementsPage {
  private readonly api = inject(StockApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly types = MOVEMENT_TYPES;
  protected readonly label = MOVEMENT_LABEL;
  protected readonly signed = signed;
  protected readonly count = formatCount;
  protected readonly pageSize = JOURNAL_PAGE_SIZE;

  protected readonly locations = signal<Location[]>([]);
  protected readonly filter = signal<JournalFilter>({});
  protected readonly result = signal<JournalPage | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  private readonly search$ = new Subject<string>();

  constructor() {
    this.api
      .locations()
      .pipe(takeUntilDestroyed())
      .subscribe({ next: (l) => this.locations.set(l) });

    this.route.queryParamMap
      .pipe(
        tap((q) => {
          this.filter.set({
            type: (q.get('type') as MovementType) ?? undefined,
            locationId: q.get('locationId') ?? undefined,
            productId: q.get('productId') ?? undefined,
            from: q.get('from') ?? undefined,
            to: q.get('to') ?? undefined,
            q: q.get('q') ?? undefined,
            page: Number(q.get('page') ?? 0),
          });
          this.loading.set(true);
          this.error.set(null);
        }),
        // Errors stay inside: a failed call must not stop the next filter change from loading.
        switchMap(() =>
          this.api.journal(this.filter()).pipe(
            catchError((err) => {
              this.error.set(errorMessage(err));
              this.loading.set(false);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((r) => {
        this.result.set(r);
        this.loading.set(false);
      });

    this.search$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((q) => this.apply({ q: q.trim() || undefined, productId: undefined }));
  }

  protected date(iso: string): string {
    return DATE_TIME.format(new Date(iso)).replace(' ', ' · ');
  }

  protected onSearch(event: Event): void {
    this.search$.next((event.target as HTMLInputElement).value);
  }

  protected onSelect(key: 'type' | 'locationId' | 'from' | 'to', event: Event): void {
    this.apply({
      [key]: (event.target as HTMLInputElement | HTMLSelectElement).value || undefined,
    });
  }

  protected goToPage(page: number): void {
    this.navigate({ ...this.filter(), page });
  }

  protected clear(): void {
    this.navigate({});
  }

  protected hasFilter(): boolean {
    const f = this.filter();
    return !!(f.type || f.locationId || f.productId || f.from || f.to || f.q);
  }

  private apply(change: Partial<JournalFilter>): void {
    this.navigate({ ...this.filter(), ...change, page: 0 });
  }

  private navigate(f: JournalFilter): void {
    this.router.navigate([], {
      queryParams: {
        type: f.type ?? null,
        locationId: f.locationId ?? null,
        productId: f.productId ?? null,
        from: f.from ?? null,
        to: f.to ?? null,
        q: f.q || null,
        page: f.page ? f.page : null,
      },
      replaceUrl: true,
    });
  }
}
