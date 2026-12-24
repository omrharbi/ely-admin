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
import { MoneyPipe } from '../../shared/format/money.pipe';
import { Pagination } from '../../shared/ui/pagination';
import { CreditOverview, CUSTOMER_PAGE_SIZE, CustomersApi } from './customers.api';
import { CreditLine } from './customers.models';

const DATE = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short' });

/** Who owes money, how much, and since when. */
@Component({
  selector: 'app-credit-page',
  imports: [RouterLink, MoneyPipe, Pagination],
  templateUrl: './credit.page.html',
  styleUrl: './credit.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreditPage {
  private readonly api = inject(CustomersApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly pageSize = CUSTOMER_PAGE_SIZE;
  protected readonly filter = signal<{ q?: string; overdueOnly?: boolean; page?: number }>({});
  protected readonly result = signal<CreditOverview | null>(null);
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
          this.api.credit(this.filter()).pipe(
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

    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((q) => {
      this.filter.set({
        q: q.get('q') ?? undefined,
        overdueOnly: q.get('overdueOnly') === 'true',
        page: Number(q.get('page') ?? 0),
      });
      this.reload$.next();
    });

    this.search$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((v) => this.navigate({ ...this.filter(), q: v.trim() || undefined, page: 0 }));
  }

  protected day(iso: string | null): string {
    return iso ? DATE.format(new Date(iso)) : '—';
  }

  protected onSearch(e: Event): void {
    this.search$.next((e.target as HTMLInputElement).value);
  }

  protected toggleOverdue(): void {
    this.navigate({ ...this.filter(), overdueOnly: !this.filter().overdueOnly, page: 0 });
  }

  protected goToPage(page: number): void {
    this.navigate({ ...this.filter(), page });
  }

  protected open(c: CreditLine): void {
    this.router.navigate(['/customers', c.customerId]);
  }

  private navigate(f: { q?: string; overdueOnly?: boolean; page?: number }): void {
    this.router.navigate([], {
      queryParams: {
        q: f.q || null,
        overdueOnly: f.overdueOnly || null,
        page: f.page ? f.page : null,
      },
      replaceUrl: true,
    });
  }
}
