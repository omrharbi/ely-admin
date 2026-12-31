import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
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
import { ArchiveButton } from '../archive/archive-button';
import { errorMessage } from '../../core/http/api-error';
import { Page } from '../../core/http/page';
import { formatMargin } from '../../shared/format/money';
import { MoneyPipe } from '../../shared/format/money.pipe';
import { Icon } from '../../shared/icon/icon';
import { Pagination } from '../../shared/ui/pagination';
import { Category, Product, ProductFilter, ProductType } from './catalog.models';
import { PRODUCT_TYPE_LABEL, PRODUCT_TYPES } from './catalog.labels';
import { CategoryApi } from './category.api';
import { PRODUCT_PAGE_SIZE, ProductApi } from './product.api';

@Component({
  selector: 'app-product-list-page',
  imports: [RouterLink, Icon, MoneyPipe, Pagination, ArchiveButton],
  templateUrl: './product-list.page.html',
  styleUrl: './product-list.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductListPage {
  private readonly api = inject(ProductApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly auth = inject(AuthService);

  protected readonly types = PRODUCT_TYPES;
  protected readonly typeLabel = PRODUCT_TYPE_LABEL;
  protected readonly pageSize = PRODUCT_PAGE_SIZE;

  protected readonly categories = signal<Category[]>([]);
  protected readonly filter = signal<ProductFilter>({});
  protected readonly result = signal<Page<Product> | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly hasFilter = computed(() => {
    const f = this.filter();
    return !!(f.q || f.type || f.categoryId || f.active != null);
  });

  private readonly search$ = new Subject<string>();

  constructor() {
    const destroyRef = inject(DestroyRef);
    inject(CategoryApi)
      .list()
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe({ next: (c) => this.categories.set(c) });

    // The URL holds the filters: back / reload keep them.
    this.route.queryParamMap
      .pipe(
        tap((q) => {
          const active = q.get('active');
          this.filter.set({
            q: q.get('q') ?? undefined,
            type: (q.get('type') as ProductType) ?? undefined,
            categoryId: q.get('categoryId') ?? undefined,
            active: active === null ? undefined : active === 'true',
            page: Number(q.get('page') ?? 0),
          });
          this.loading.set(true);
          this.error.set(null);
        }),
        // Errors stay inside: a failed call must not stop the next filter change from loading.
        switchMap(() =>
          this.api.list(this.filter()).pipe(
            catchError((err) => {
              this.error.set(errorMessage(err));
              this.loading.set(false);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(destroyRef),
      )
      .subscribe((page) => {
        this.result.set(page);
        this.loading.set(false);
      });

    this.search$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(destroyRef))
      .subscribe((q) => this.apply({ q: q.trim() || undefined }));
  }

  /** Sent to the archive from its row. */
  protected removed(id: string): void {
    this.result.update((r) =>
      r
        ? {
            ...r,
            content: r.content.filter((x) => x.id !== id),
            totalElements: r.totalElements - 1,
          }
        : r,
    );
  }

  protected onSearch(event: Event): void {
    this.search$.next((event.target as HTMLInputElement).value);
  }

  protected setType(type: ProductType | undefined): void {
    this.apply({ type });
  }

  protected onCategory(event: Event): void {
    this.apply({ categoryId: (event.target as HTMLSelectElement).value || undefined });
  }

  protected onActive(event: Event): void {
    const v = (event.target as HTMLSelectElement).value;
    this.apply({ active: v === '' ? undefined : v === 'true' });
  }

  protected goToPage(page: number): void {
    this.navigate({ ...this.filter(), page });
  }

  protected clear(): void {
    this.navigate({});
  }

  protected margin(p: Product): string | null {
    if (p.purchasePriceTtcCents == null) {
      return null;
    }
    return formatMargin(p.salePriceCents - p.purchasePriceTtcCents, p.salePriceCents);
  }

  protected open(p: Product): void {
    this.router.navigate(['/products', p.id]);
  }

  /** Any filter change goes back to page 1. */
  private apply(change: Partial<ProductFilter>): void {
    this.navigate({ ...this.filter(), ...change, page: 0 });
  }

  private navigate(f: ProductFilter): void {
    this.router.navigate([], {
      queryParams: {
        q: f.q || null,
        type: f.type ?? null,
        categoryId: f.categoryId ?? null,
        active: f.active ?? null,
        page: f.page ? f.page : null,
      },
      replaceUrl: true,
    });
  }
}
