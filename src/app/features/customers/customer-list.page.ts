import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder } from '@angular/forms';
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
import { RelativeTimePipe } from '../../shared/format/relative-time';
import { Icon } from '../../shared/icon/icon';
import { Drawer } from '../../shared/ui/drawer';
import { Pagination } from '../../shared/ui/pagination';
import { ToastService } from '../../shared/ui/toast.service';
import { buildCustomerForm, toCustomerRequest } from './customer-form';
import { CustomerFields } from './customer-fields';
import { CUSTOMER_PAGE_SIZE, CustomersApi } from './customers.api';
import { CUSTOMER_ERRORS } from './customers.labels';
import { Customer } from './customers.models';

@Component({
  selector: 'app-customer-list-page',
  imports: [RouterLink, Icon, Pagination, Drawer, CustomerFields, RelativeTimePipe],
  templateUrl: './customer-list.page.html',
  styleUrl: './customer-list.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerListPage {
  private readonly api = inject(CustomersApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly pageSize = CUSTOMER_PAGE_SIZE;
  protected readonly filter = signal<{ q?: string; city?: string; page?: number }>({});
  protected readonly result = signal<Page<Customer> | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly creating = signal(false);
  protected readonly form = buildCustomerForm(inject(NonNullableFormBuilder));
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);

  private readonly reload$ = new Subject<void>();
  private readonly search$ = new Subject<{ key: 'q' | 'city'; value: string }>();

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
        q: q.get('q') ?? undefined,
        city: q.get('city') ?? undefined,
        page: Number(q.get('page') ?? 0),
      });
      this.reload$.next();
    });

    this.search$
      .pipe(
        debounceTime(300),
        distinctUntilChanged((a, b) => a.key === b.key && a.value === b.value),
        takeUntilDestroyed(),
      )
      .subscribe(({ key, value }) =>
        this.navigate({ ...this.filter(), [key]: value.trim() || undefined, page: 0 }),
      );
  }

  protected onSearch(key: 'q' | 'city', e: Event): void {
    this.search$.next({ key, value: (e.target as HTMLInputElement).value });
  }

  protected goToPage(page: number): void {
    this.navigate({ ...this.filter(), page });
  }

  protected open(c: Customer): void {
    this.router.navigate(['/customers', c.id]);
  }

  protected startCreate(): void {
    this.form.reset();
    this.saveError.set(null);
    this.creating.set(true);
  }

  protected create(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.saveError.set(null);
    this.api
      .create(toCustomerRequest(this.form))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (c) => {
          this.saving.set(false);
          this.creating.set(false);
          this.toast.ok(`Client « ${c.fullName} » ajouté`);
          this.router.navigate(['/customers', c.id]);
        },
        error: (err) => {
          this.saving.set(false);
          this.saveError.set(errorMessage(err, CUSTOMER_ERRORS));
        },
      });
  }

  private navigate(f: { q?: string; city?: string; page?: number }): void {
    this.router.navigate([], {
      queryParams: { q: f.q || null, city: f.city || null, page: f.page ? f.page : null },
      replaceUrl: true,
    });
  }
}
