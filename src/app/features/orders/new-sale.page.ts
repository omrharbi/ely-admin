import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  forkJoin,
  map,
  of,
  startWith,
  Subject,
  switchMap,
} from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { errorMessage } from '../../core/http/api-error';
import { formatCents, parseMoney, toMoneyInput } from '../../shared/format/money';
import { MoneyPipe } from '../../shared/format/money.pipe';
import { Icon } from '../../shared/icon/icon';
import { ToastService } from '../../shared/ui/toast.service';
import { ProductApi } from '../catalog/product.api';
import { StockApi } from '../stock/stock.api';
import { Location } from '../stock/stock.models';
import { CustomersApi } from '../customers/customers.api';
import { OrdersApi } from './orders.api';
import { ORDER_ERRORS, PAYMENT_LABEL, SHOP_PAYMENTS } from './orders.labels';
import { BuyerType, NewOrderRequest, PaymentMethod } from './orders.models';

interface SearchHit {
  productId: string;
  name: string;
  brand: string;
  reference: string | null;
  priceCents: number;
  /** Available in the chosen garage; null when unknown. */
  available: number | null;
}

interface Line {
  productId: string;
  name: string;
  quantity: number;
  /** Catalogue price; priceText is what the ADMIN may change it to. */
  catalogPriceCents: number;
  priceText: string;
  available: number | null;
}

const MONEY = /^\s*\d[\d\s]*([.,]\d{1,2})?\s*$/;

/** Counter sale (delivered now) or phone order to deliver later. */
@Component({
  selector: 'app-new-sale-page',
  imports: [ReactiveFormsModule, RouterLink, Icon, MoneyPipe],
  templateUrl: './new-sale.page.html',
  styleUrl: './new-sale.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewSalePage {
  private readonly products = inject(ProductApi);
  private readonly stock = inject(StockApi);
  private readonly orders = inject(OrdersApi);
  private readonly customers = inject(CustomersApi);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly auth = inject(AuthService);

  protected readonly paymentLabel = PAYMENT_LABEL;
  protected readonly shopPayments = SHOP_PAYMENTS;

  protected readonly locations = signal<Location[]>([]);
  protected readonly lines = signal<Line[]>([]);
  protected readonly query = signal('');
  protected readonly hits = signal<SearchHit[]>([]);
  protected readonly searching = signal(false);
  protected readonly linesTouched = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  /** Name of the existing customer found from the phone number. */
  protected readonly knownCustomer = signal<string | null>(null);
  /** The paid amount follows the total until the user types in it. */
  private paidEdited = false;

  protected readonly form = inject(NonNullableFormBuilder).group({
    fullName: ['', [Validators.required, Validators.maxLength(120)]],
    phone: [
      '',
      [Validators.required, Validators.maxLength(25), Validators.pattern(/^[+\d][\d\s.-]{5,}$/)],
    ],
    city: ['', [Validators.required, Validators.maxLength(80)]],
    address: ['', Validators.maxLength(300)],
    email: ['', [Validators.email, Validators.maxLength(160)]],
    buyerType: ['PERSON' as BuyerType],
    cin: ['', Validators.pattern(/^[A-Za-z]{1,2}\d{1,7}$/)],
    ice: ['', Validators.pattern(/^\d{15}$/)],
    locationId: [''],
    deliveredNow: [true],
    paymentMethod: ['CASH' as PaymentMethod],
    discount: ['', Validators.pattern(MONEY)],
    paid: ['', Validators.pattern(MONEY)],
    dueDate: [''],
    note: ['', Validators.maxLength(500)],
  });

  private readonly values = toSignal(this.form.valueChanges.pipe(startWith(null)));

  protected readonly itemsTotal = computed(() =>
    this.lines().reduce((sum, l) => sum + this.unitPrice(l) * l.quantity, 0),
  );
  protected readonly discount = computed(() => {
    this.values();
    return this.auth.isAdmin() ? (parseMoney(this.form.controls.discount.value) ?? 0) : 0;
  });
  protected readonly total = computed(() => Math.max(0, this.itemsTotal() - this.discount()));
  protected readonly paid = computed(() => {
    this.values();
    return parseMoney(this.form.controls.paid.value) ?? 0;
  });
  protected readonly remaining = computed(() => Math.max(0, this.total() - this.paid()));
  protected readonly deliveredNow = computed(() => {
    this.values();
    return this.form.controls.deliveredNow.value;
  });
  protected readonly company = computed(() => {
    this.values();
    return this.form.controls.buyerType.value === 'COMPANY';
  });

  private readonly search$ = new Subject<string>();

  constructor() {
    this.stock
      .locations()
      .pipe(takeUntilDestroyed())
      .subscribe((list) => {
        this.locations.set(list);
        const def = list.find((l) => l.isDefault) ?? list[0];
        if (def && !this.form.controls.locationId.value) {
          this.form.controls.locationId.setValue(def.id);
        }
      });

    // Price from the catalogue, availability from the chosen garage.
    this.search$
      .pipe(
        debounceTime(250),
        distinctUntilChanged(),
        switchMap((q) => {
          if (q.trim().length < 2) {
            this.searching.set(false);
            return of([] as SearchHit[]);
          }
          this.searching.set(true);
          const locationId = this.form.controls.locationId.value || undefined;
          return forkJoin({
            products: this.products.list({ q, active: true }),
            stock: this.stock.list({ q, locationId }).pipe(catchError(() => of(null))),
          }).pipe(
            map(({ products, stock }) =>
              products.content.slice(0, 8).map((p) => ({
                productId: p.id,
                name: p.name,
                brand: p.brand,
                reference: p.reference,
                priceCents: p.salePriceCents,
                available: locationId
                  ? (stock?.content.find((s) => s.productId === p.id && s.locationId === locationId)
                      ?.available ?? 0)
                  : null,
              })),
            ),
            catchError(() => of([] as SearchHit[])),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((hits) => {
        this.hits.set(hits);
        this.searching.set(false);
      });

    this.form.controls.buyerType.valueChanges.pipe(takeUntilDestroyed()).subscribe((t) => {
      const ice = this.form.controls.ice;
      if (t === 'COMPANY') {
        ice.addValidators(Validators.required);
      } else {
        ice.removeValidators(Validators.required);
      }
      ice.updateValueAndValidity();
    });
  }

  protected onQuery(e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    this.query.set(v);
    this.search$.next(v);
  }

  protected onQueryKey(e: KeyboardEvent): void {
    if (e.key === 'Enter') {
      e.preventDefault();
      const first = this.hits()[0];
      if (first) this.add(first);
    } else if (e.key === 'Escape') {
      this.clearSearch();
    }
  }

  protected add(hit: SearchHit): void {
    this.lines.update((list) => {
      const existing = list.find((l) => l.productId === hit.productId);
      if (existing) {
        return list.map((l) =>
          l.productId === hit.productId ? { ...l, quantity: Math.min(500, l.quantity + 1) } : l,
        );
      }
      return [
        ...list,
        {
          productId: hit.productId,
          name: hit.name,
          quantity: 1,
          catalogPriceCents: hit.priceCents,
          priceText: toMoneyInput(hit.priceCents),
          available: hit.available,
        },
      ];
    });
    this.clearSearch();
    this.syncPaid();
  }

  protected setQuantity(line: Line, value: number): void {
    const q = Math.max(1, Math.min(500, Math.floor(value) || 1));
    this.lines.update((list) =>
      list.map((l) => (l.productId === line.productId ? { ...l, quantity: q } : l)),
    );
    this.syncPaid();
  }

  protected setPrice(line: Line, text: string): void {
    this.lines.update((list) =>
      list.map((l) => (l.productId === line.productId ? { ...l, priceText: text } : l)),
    );
    this.syncPaid();
  }

  protected remove(line: Line): void {
    this.lines.update((list) => list.filter((l) => l.productId !== line.productId));
    this.syncPaid();
  }

  protected unitPrice(l: Line): number {
    return this.auth.isAdmin()
      ? (parseMoney(l.priceText) ?? l.catalogPriceCents)
      : l.catalogPriceCents;
  }

  protected priceInvalid(l: Line): boolean {
    return this.auth.isAdmin() && parseMoney(l.priceText) == null;
  }

  /** Known phone: fill the empty fields with what the shop already has. */
  protected lookupPhone(): void {
    const phone = this.form.controls.phone.value.trim();
    this.knownCustomer.set(null);
    if (this.form.controls.phone.invalid || !phone) return;
    this.customers
      .byPhone(phone)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (c) => {
          this.knownCustomer.set(c.fullName);
          const f = this.form.controls;
          const fill = (ctrl: typeof f.fullName, value: string | null) => {
            if (!ctrl.value.trim() && value) ctrl.setValue(value);
          };
          fill(f.fullName, c.fullName);
          fill(f.city, c.city);
          fill(f.address, c.address);
          fill(f.email, c.email);
        },
        error: () => undefined,
      });
  }

  protected onPaidInput(): void {
    this.paidEdited = true;
  }

  protected onDiscountInput(): void {
    this.syncPaid();
  }

  protected payAll(): void {
    this.paidEdited = false;
    this.syncPaid();
  }

  protected money(cents: number): string {
    return formatCents(cents);
  }

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  protected submit(): void {
    this.linesTouched.set(true);
    this.error.set(null);
    if (
      this.form.invalid ||
      this.lines().length === 0 ||
      this.lines().some((l) => this.priceInvalid(l))
    ) {
      this.form.markAllAsTouched();
      this.error.set(
        this.lines().length === 0
          ? 'Ajoutez au moins un article.'
          : 'Vérifiez les champs en rouge.',
      );
      return;
    }
    if (this.discount() > this.itemsTotal()) {
      this.error.set(ORDER_ERRORS['DISCOUNT_TOO_HIGH']);
      return;
    }
    const v = this.form.getRawValue();
    const now = v.deliveredNow;
    if (now && this.paid() > this.total()) {
      this.error.set('Le montant payé dépasse le total.');
      return;
    }
    const body: NewOrderRequest = {
      customer: {
        fullName: v.fullName.trim(),
        phone: v.phone.trim(),
        email: v.email.trim() || null,
        city: v.city.trim(),
        address: v.address.trim() || null,
      },
      items: this.lines().map((l) => {
        const price = this.unitPrice(l);
        return {
          productId: l.productId,
          quantity: l.quantity,
          unitPriceCents: this.auth.isAdmin() && price !== l.catalogPriceCents ? price : null,
        };
      }),
      paymentMethod: v.paymentMethod,
      deliveredNow: now,
      chargeDelivery: false,
      note: v.note.trim() || null,
      locationId: v.locationId || null,
      discountCents: this.discount() > 0 ? this.discount() : null,
      buyer:
        v.buyerType === 'COMPANY'
          ? { type: 'COMPANY', cin: null, ice: v.ice.trim() }
          : v.cin.trim()
            ? { type: 'PERSON', cin: v.cin.trim().toUpperCase(), ice: null }
            : null,
      paidNowCents: now ? this.paid() : null,
      dueDate: now && this.remaining() > 0 ? v.dueDate || null : null,
    };
    this.saving.set(true);
    this.orders
      .create(body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (o) => {
          this.saving.set(false);
          this.toast.ok(
            now ? `Vente ${o.orderNumber} enregistrée` : `Commande ${o.orderNumber} créée`,
          );
          this.router.navigate(['/orders', o.id], { replaceUrl: true });
        },
        error: (err) => {
          this.saving.set(false);
          this.error.set(errorMessage(err, ORDER_ERRORS));
        },
      });
  }

  private clearSearch(): void {
    this.query.set('');
    this.hits.set([]);
    this.search$.next('');
  }

  private syncPaid(): void {
    if (!this.paidEdited) {
      // Computed values update on the next read: compute the total here.
      const items = this.lines().reduce((s, l) => s + this.unitPrice(l) * l.quantity, 0);
      const discount = this.auth.isAdmin()
        ? (parseMoney(this.form.controls.discount.value) ?? 0)
        : 0;
      this.form.controls.paid.setValue(toMoneyInput(Math.max(0, items - discount)));
    }
  }
}
