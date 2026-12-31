import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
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
import { ArchiveButton } from '../archive/archive-button';
import { errorMessage } from '../../core/http/api-error';
import { Page } from '../../core/http/page';
import { Icon } from '../../shared/icon/icon';
import { Drawer } from '../../shared/ui/drawer';
import { Pagination } from '../../shared/ui/pagination';
import { ToastService } from '../../shared/ui/toast.service';
import {
  Supplier,
  SUPPLIER_ERRORS,
  SUPPLIER_PAGE_SIZE,
  SupplierRequest,
  SuppliersApi,
} from './suppliers.api';

interface Filter {
  q?: string;
  active?: boolean;
  page?: number;
}

/** ADMIN: who the shop buys from. Linked to products (purchase prices, stats by supplier). */
@Component({
  selector: 'app-suppliers-page',
  imports: [ReactiveFormsModule, RouterLink, Icon, Drawer, Pagination, ArchiveButton],
  templateUrl: './suppliers.page.html',
  styleUrl: './suppliers.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SuppliersPage {
  private readonly api = inject(SuppliersApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly pageSize = SUPPLIER_PAGE_SIZE;
  protected readonly filter = signal<Filter>({});
  protected readonly result = signal<Page<Supplier> | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  /** null = closed, 'new' or the supplier being edited. */
  protected readonly editing = signal<Supplier | 'new' | null>(null);
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    phone: ['', Validators.maxLength(25)],
    email: ['', [Validators.email, Validators.maxLength(160)]],
    city: ['', Validators.maxLength(80)],
    address: ['', Validators.maxLength(300)],
    iceNumber: ['', Validators.pattern(/^\d{15}$/)],
    note: ['', Validators.maxLength(500)],
    active: [true],
  });
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);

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
      const active = q.get('active');
      this.filter.set({
        q: q.get('q') ?? undefined,
        active: active === null ? undefined : active === 'true',
        page: Number(q.get('page') ?? 0),
      });
      this.reload$.next();
    });

    this.search$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((v) => this.navigate({ ...this.filter(), q: v.trim() || undefined, page: 0 }));
  }

  protected onSearch(e: Event): void {
    this.search$.next((e.target as HTMLInputElement).value);
  }

  protected onActive(e: Event): void {
    const v = (e.target as HTMLSelectElement).value;
    this.navigate({ ...this.filter(), active: v === '' ? undefined : v === 'true', page: 0 });
  }

  protected goToPage(page: number): void {
    this.navigate({ ...this.filter(), page });
  }

  protected open(s: Supplier | 'new'): void {
    this.saveError.set(null);
    if (s === 'new') {
      this.form.reset();
    } else {
      this.form.reset({
        name: s.name,
        phone: s.phone ?? '',
        email: s.email ?? '',
        city: s.city ?? '',
        address: s.address ?? '',
        iceNumber: s.iceNumber ?? '',
        note: s.note ?? '',
        active: s.active,
      });
    }
    this.editing.set(s);
  }

  protected onArchived(): void {
    this.editing.set(null);
    this.reload$.next();
  }

  protected bad(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const body: SupplierRequest = {
      name: v.name.trim(),
      phone: v.phone.trim() || null,
      email: v.email.trim() || null,
      city: v.city.trim() || null,
      address: v.address.trim() || null,
      iceNumber: v.iceNumber.trim() || null,
      note: v.note.trim() || null,
      active: v.active,
    };
    const current = this.editing();
    const call =
      current && current !== 'new' ? this.api.update(current.id, body) : this.api.create(body);
    this.saving.set(true);
    this.saveError.set(null);
    call.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (s) => {
        this.saving.set(false);
        this.editing.set(null);
        this.toast.ok(
          current === 'new' ? `Fournisseur « ${s.name} » ajouté` : 'Fournisseur enregistré',
        );
        this.reload$.next();
      },
      error: (err) => {
        this.saving.set(false);
        this.saveError.set(errorMessage(err, SUPPLIER_ERRORS));
      },
    });
  }

  private navigate(f: Filter): void {
    this.router.navigate([], {
      queryParams: { q: f.q || null, active: f.active ?? null, page: f.page ? f.page : null },
      replaceUrl: true,
    });
  }
}
