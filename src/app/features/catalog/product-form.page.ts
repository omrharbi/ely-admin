import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { startWith } from 'rxjs';
import { ArchiveButton } from '../archive/archive-button';
import { AuthService } from '../../core/auth/auth.service';
import { errorMessage } from '../../core/http/api-error';
import { formatCents, formatMargin, parseMoney } from '../../shared/format/money';
import { Icon } from '../../shared/icon/icon';
import { ToastService } from '../../shared/ui/toast.service';
import { Category, Photo, Product, ProductType, Ref } from './catalog.models';
import { CATALOG_ERRORS, PRODUCT_TYPES, SEASONS } from './catalog.labels';
import { CategoryApi } from './category.api';
import { applyType, buildProductForm, fillForm, showError, toRequest } from './product-form';
import { ProductApi } from './product.api';
import { ProductPhotos } from './product-photos';
import { SupplierOptionsApi } from './supplier-options.api';

/** /products/new and /products/:id (same page, create or edit). */
@Component({
  selector: 'app-product-form-page',
  imports: [ReactiveFormsModule, RouterLink, Icon, ProductPhotos, ArchiveButton],
  templateUrl: './product-form.page.html',
  styleUrl: './product-form.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductFormPage implements OnInit {
  /** Route param; undefined on /products/new. */
  readonly id = input<string>();

  private readonly api = inject(ProductApi);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly suppliersApi = inject(SupplierOptionsApi);
  protected readonly auth = inject(AuthService);

  protected readonly form = buildProductForm(inject(NonNullableFormBuilder));
  protected readonly types = PRODUCT_TYPES;
  protected readonly seasons = SEASONS;
  protected readonly showError = showError;

  protected readonly product = signal<Product | null>(null);
  protected readonly photos = signal<Photo[]>([]);
  protected readonly pendingFiles = signal<File[]>([]);
  protected readonly categories = signal<Category[]>([]);
  protected readonly suppliers = signal<Ref[]>([]);
  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);

  protected readonly isNew = computed(() => !this.id());

  private readonly values = toSignal(this.form.valueChanges.pipe(startWith(null)));
  protected readonly type = computed(() => {
    this.values();
    return this.form.controls.type.value;
  });

  /** Live figures under the prices: HT, purchase TTC, margin. */
  protected readonly priceInfo = computed(() => {
    this.values();
    const v = this.form.getRawValue();
    const sale = parseMoney(v.salePrice);
    const vat = Number(v.saleVatRate) || 0;
    const purchase = parseMoney(v.purchasePrice);
    const purchaseTtc =
      purchase == null ? null : Math.round(purchase * (1 + (Number(v.purchaseVatRate) || 0) / 100));
    return {
      saleHt: sale == null ? null : formatCents(Math.round(sale / (1 + vat / 100))),
      purchaseTtc: purchaseTtc == null ? null : formatCents(purchaseTtc),
      margin:
        sale != null && purchaseTtc != null
          ? `${formatCents(sale - purchaseTtc)} MAD (${formatMargin(sale - purchaseTtc, sale) ?? '—'})`
          : null,
      loss: sale != null && purchaseTtc != null && sale < purchaseTtc,
    };
  });

  constructor() {
    applyType(this.form, 'TIRE');
    this.form.controls.type.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((t) => applyType(this.form, t));
    inject(CategoryApi)
      .list()
      .pipe(takeUntilDestroyed())
      .subscribe({ next: (c) => this.categories.set(c) });
  }

  ngOnInit(): void {
    if (this.auth.isAdmin()) {
      this.loadSuppliers();
    }
    const id = this.id();
    if (id) {
      this.load(id);
    }
  }

  protected setType(type: ProductType): void {
    this.form.controls.type.setValue(type);
  }

  protected goToList(): void {
    void this.router.navigate(['/products']);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.focusFirstError();
      return;
    }
    this.saving.set(true);
    this.saveError.set(null);
    const request = toRequest(this.form, this.auth.isAdmin());
    const id = this.id();
    const call = id ? this.api.update(id, request) : this.api.create(request, this.pendingFiles());
    call.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (saved) => {
        this.saving.set(false);
        if (id) {
          this.setProduct(saved);
          this.toast.ok('Article enregistré');
        } else {
          this.toast.ok('Article créé');
          this.router.navigate(['/products', saved.id], { replaceUrl: true });
        }
      },
      error: (err) => {
        this.saving.set(false);
        this.saveError.set(errorMessage(err, CATALOG_ERRORS));
      },
    });
  }

  private load(id: string): void {
    this.loading.set(true);
    this.api
      .get(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (p) => {
          this.setProduct(p);
          this.loading.set(false);
        },
        error: (err) => {
          this.loadError.set(errorMessage(err));
          this.loading.set(false);
        },
      });
  }

  private loadSuppliers(): void {
    this.suppliersApi
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (s) => this.suppliers.set(s) });
  }

  private setProduct(p: Product): void {
    this.product.set(p);
    this.photos.set(p.photos);
    fillForm(this.form, p);
  }

  private focusFirstError(): void {
    setTimeout(() => {
      const el = this.host.nativeElement.querySelector<HTMLElement>(
        'input.ng-invalid, select.ng-invalid, textarea.ng-invalid',
      );
      el?.focus();
    });
  }
}
