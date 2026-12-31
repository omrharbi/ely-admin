import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { errorMessage } from '../../core/http/api-error';
import { Page } from '../../core/http/page';
import { MoneyPipe } from '../../shared/format/money.pipe';
import { RelativeTimePipe } from '../../shared/format/relative-time';
import { Icon } from '../../shared/icon/icon';
import { ORDER_STATUS } from '../../shared/labels/order-labels';
import { ToastService } from '../../shared/ui/toast.service';
import { ArchiveButton } from '../archive/archive-button';
import { OrdersApi } from '../orders/orders.api';
import { PAYMENT_LABEL } from '../orders/orders.labels';
import { OrderSummary } from '../orders/orders.models';
import { buildCustomerForm, fillCustomerForm, toCustomerRequest } from './customer-form';
import { CustomerFields } from './customer-fields';
import { CustomersApi } from './customers.api';
import { CUSTOMER_ERRORS } from './customers.labels';
import { Customer, CustomerCredit } from './customers.models';

const DATE = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short' });

/** One customer: details (editable), what they owe, their orders. */
@Component({
  selector: 'app-customer-detail-page',
  imports: [RouterLink, Icon, MoneyPipe, RelativeTimePipe, CustomerFields, ArchiveButton],
  templateUrl: './customer-detail.page.html',
  styleUrl: './customer-detail.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerDetailPage {
  readonly id = input.required<string>();

  private readonly api = inject(CustomersApi);
  private readonly orders = inject(OrdersApi);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);

  protected readonly statusLabel = ORDER_STATUS;
  protected readonly paymentLabel = PAYMENT_LABEL;

  protected readonly customer = signal<Customer | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly credit = signal<CustomerCredit | null>(null);
  protected readonly creditError = signal<string | null>(null);
  protected readonly history = signal<Page<OrderSummary> | null>(null);

  protected readonly editing = signal(false);
  protected readonly form = buildCustomerForm(inject(NonNullableFormBuilder));
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);

  constructor() {
    effect(() => this.load(this.id()));
  }

  protected goToList(): void {
    void this.router.navigate(['/customers']);
  }

  protected day(iso: string | null): string {
    return iso ? DATE.format(new Date(iso)) : '—';
  }

  protected whatsapp(c: Customer): string | null {
    return c.whatsappNumber ? `https://wa.me/${c.whatsappNumber}` : null;
  }

  protected startEdit(): void {
    fillCustomerForm(this.form, this.customer()!);
    this.saveError.set(null);
    this.editing.set(true);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.saveError.set(null);
    this.api
      .update(this.id(), toCustomerRequest(this.form))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (c) => {
          this.saving.set(false);
          this.editing.set(false);
          this.customer.set(c);
          this.toast.ok('Client enregistré');
        },
        error: (err) => {
          this.saving.set(false);
          this.saveError.set(errorMessage(err, CUSTOMER_ERRORS));
        },
      });
  }

  private load(id: string): void {
    this.loadError.set(null);
    this.api
      .get(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (c) => this.customer.set(c),
        error: (err) => this.loadError.set(errorMessage(err)),
      });
    this.api
      .customerCredit(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (c) => this.credit.set(c),
        error: (err) => this.creditError.set(errorMessage(err)),
      });
    this.orders
      .list({ customerId: id })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (p) => this.history.set(p) });
  }
}
