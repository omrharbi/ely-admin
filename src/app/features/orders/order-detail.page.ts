import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { errorMessage } from '../../core/http/api-error';
import { parseMoney, toMoneyInput } from '../../shared/format/money';
import { MoneyPipe } from '../../shared/format/money.pipe';
import { openBlob } from '../../shared/format/open-blob';
import { RelativeTimePipe } from '../../shared/format/relative-time';
import { Icon } from '../../shared/icon/icon';
import { ORDER_STATUS } from '../../shared/labels/order-labels';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog';
import { ToastService } from '../../shared/ui/toast.service';
import { ArchiveButton } from '../archive/archive-button';
import { OrdersApi } from './orders.api';
import {
  ORDER_ERRORS,
  PAYMENT_LABEL,
  SHOP_PAYMENTS,
  STATUS_ACTION,
  STATUS_DONE,
  TRANSFER_LABEL,
} from './orders.labels';
import { OrderDetail, OrderStatus, Payment, PaymentMethod } from './orders.models';
import { StatusDialog } from './status-dialog';

const DATE_TIME = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
const DATE = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short' });
const MONEY = /^\s*\d[\d\s]*([.,]\d{1,2})?\s*$/;

@Component({
  selector: 'app-order-detail-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    Icon,
    MoneyPipe,
    RelativeTimePipe,
    StatusDialog,
    ConfirmDialog,
    ArchiveButton,
  ],
  templateUrl: './order-detail.page.html',
  styleUrl: './order-detail.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderDetailPage {
  readonly id = input.required<string>();

  private readonly api = inject(OrdersApi);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly statusLabel = ORDER_STATUS;
  protected readonly paymentLabel = PAYMENT_LABEL;
  protected readonly transferLabel = TRANSFER_LABEL;
  protected readonly actionLabel = STATUS_ACTION;
  protected readonly shopPayments = SHOP_PAYMENTS;

  protected readonly order = signal<OrderDetail | null>(null);
  protected readonly paymentToDelete = signal<Payment | null>(null);
  protected readonly deletingPayment = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly target = signal<OrderStatus | null>(null);

  /** Forward steps as buttons; cancel / return apart, as they undo the order. */
  protected readonly forward = computed(() =>
    (this.order()?.nextStatuses ?? []).filter((s) => s !== 'CANCELLED' && s !== 'RETURNED'),
  );
  protected readonly undo = computed(() =>
    (this.order()?.nextStatuses ?? []).filter((s) => s === 'CANCELLED' || s === 'RETURNED'),
  );
  protected readonly canPay = computed(() => {
    const o = this.order();
    return !!o && o.status === 'DELIVERED' && o.balanceCents > 0;
  });
  protected readonly overdue = computed(() => {
    const o = this.order();
    return (
      !!o?.dueDate &&
      o.balanceCents > 0 &&
      new Date(o.dueDate) < new Date(new Date().toDateString())
    );
  });

  protected readonly payForm = this.fb.group({
    amount: ['', [Validators.required, Validators.pattern(MONEY)]],
    method: this.fb.control<PaymentMethod>('CASH'),
    note: ['', Validators.maxLength(300)],
  });
  protected readonly paying = signal(false);
  protected readonly payError = signal<string | null>(null);

  protected readonly rejecting = signal(false);
  protected readonly rejectReason = this.fb.control('', [
    Validators.required,
    Validators.maxLength(300),
  ]);
  protected readonly transferBusy = signal(false);
  protected readonly transferError = signal<string | null>(null);

  constructor() {
    effect(() => this.load(this.id()));
  }

  protected date(iso: string | null): string {
    return iso ? DATE_TIME.format(new Date(iso)) : '—';
  }

  protected day(iso: string | null): string {
    return iso ? DATE.format(new Date(iso)) : '—';
  }

  protected margin(): string | null {
    const o = this.order();
    if (!o || o.profitCents == null || o.totalCents === 0) return null;
    return `${((o.profitCents / o.totalCents) * 100).toFixed(1).replace('.', ',')} %`;
  }

  protected onStatusDone(o: OrderDetail): void {
    this.target.set(null);
    this.setOrder(o);
    this.toast.ok(STATUS_DONE[o.status]);
  }

  protected pay(): void {
    const o = this.order();
    if (!o) return;
    if (this.payForm.invalid) {
      this.payForm.markAllAsTouched();
      return;
    }
    const v = this.payForm.getRawValue();
    const amount = parseMoney(v.amount);
    if (!amount || amount > o.balanceCents) {
      this.payError.set('Le montant doit être entre 0,01 et le reste à payer.');
      return;
    }
    this.paying.set(true);
    this.payError.set(null);
    this.api
      .addPayment(o.id, { amountCents: amount, method: v.method, note: v.note.trim() || null })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (saved) => {
          this.paying.set(false);
          this.setOrder(saved);
          this.toast.ok('Paiement enregistré');
        },
        error: (err) => {
          this.paying.set(false);
          this.payError.set(errorMessage(err, ORDER_ERRORS));
        },
      });
  }

  protected goToList(): void {
    void this.router.navigate(['/orders']);
  }

  protected deletePayment(): void {
    const p = this.paymentToDelete();
    const o = this.order();
    if (!p || !o) return;
    this.deletingPayment.set(true);
    this.api
      .deletePayment(o.id, p.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.deletingPayment.set(false);
          this.paymentToDelete.set(null);
          this.setOrder(updated);
          this.toast.ok('Paiement supprimé : le montant redevient dû');
        },
        error: (err) => {
          this.deletingPayment.set(false);
          this.paymentToDelete.set(null);
          this.toast.error(errorMessage(err, ORDER_ERRORS));
        },
      });
  }

  protected openInvoice(): void {
    const o = this.order()!;
    openBlob(this.api.invoice(o.id), `facture-${o.invoiceNumber}.pdf`, (err) =>
      this.toast.error(errorMessage(err, ORDER_ERRORS)),
    );
  }

  protected openReceipt(): void {
    const o = this.order()!;
    openBlob(this.api.receipt(o.id), `recu-${o.orderNumber}`, (err) =>
      this.toast.error(errorMessage(err, ORDER_ERRORS)),
    );
  }

  protected validateTransfer(): void {
    this.transfer(
      this.api.validateTransfer(this.order()!.id),
      'Virement validé : la commande peut être expédiée',
    );
  }

  protected rejectTransfer(): void {
    if (this.rejectReason.invalid) {
      this.rejectReason.markAsTouched();
      return;
    }
    this.transfer(
      this.api.rejectTransfer(this.order()!.id, this.rejectReason.value.trim()),
      'Reçu refusé : le client voit la raison sur sa page de suivi',
    );
  }

  protected whatsapp(o: OrderDetail): string | null {
    return o.customer.whatsappNumber ? `https://wa.me/${o.customer.whatsappNumber}` : null;
  }

  private transfer(call: ReturnType<OrdersApi['validateTransfer']>, message: string): void {
    this.transferBusy.set(true);
    this.transferError.set(null);
    call.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (o) => {
        this.transferBusy.set(false);
        this.rejecting.set(false);
        this.rejectReason.reset();
        this.setOrder(o);
        this.toast.ok(message);
      },
      error: (err) => {
        this.transferBusy.set(false);
        this.transferError.set(errorMessage(err, ORDER_ERRORS));
      },
    });
  }

  private setOrder(o: OrderDetail): void {
    this.order.set(o);
    this.payForm.reset({ amount: toMoneyInput(o.balanceCents), method: 'CASH', note: '' });
    this.payError.set(null);
  }

  private load(id: string): void {
    this.loadError.set(null);
    this.api
      .get(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (o) => this.setOrder(o),
        error: (err) => this.loadError.set(errorMessage(err, ORDER_ERRORS)),
      });
  }
}
