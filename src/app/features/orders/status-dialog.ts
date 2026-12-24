import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { errorMessage } from '../../core/http/api-error';
import { formatCents, parseMoney, toMoneyInput } from '../../shared/format/money';
import { OrdersApi } from './orders.api';
import { ORDER_ERRORS, STATUS_ACTION } from './orders.labels';
import { OrderDetail, OrderStatus } from './orders.models';

const MONEY = /^\s*\d[\d\s]*([.,]\d{1,2})?\s*$/;

/**
 * Moving an order to its next status. Asks only what that step needs:
 * tracking number when shipped; amount received (and due date if partly paid) when delivered;
 * a reason when cancelled or returned.
 */
@Component({
  selector: 'app-status-dialog',
  imports: [ReactiveFormsModule],
  templateUrl: './status-dialog.html',
  styleUrl: './status-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusDialog {
  readonly order = input.required<OrderDetail>();
  /** null = closed. */
  readonly target = input<OrderStatus | null>(null);
  readonly done = output<OrderDetail>();
  readonly closed = output<void>();

  private readonly api = inject(OrdersApi);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly form = inject(NonNullableFormBuilder).group({
    note: ['', Validators.maxLength(300)],
    trackingNumber: ['', Validators.maxLength(80)],
    paid: ['', Validators.pattern(MONEY)],
    dueDate: [''],
  });
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly action = STATUS_ACTION;

  protected readonly destructive = computed(
    () => this.target() === 'CANCELLED' || this.target() === 'RETURNED',
  );
  /** A shop sale delivered later can be partly paid (credit). Site orders are paid in full. */
  protected readonly canBeCredit = computed(
    () => this.target() === 'DELIVERED' && this.order().channel === 'SHOP',
  );

  protected readonly remaining = computed(() => {
    this.target();
    const paid = parseMoney(this.form.controls.paid.value);
    return paid == null ? null : this.order().totalCents - paid;
  });

  constructor() {
    effect(() => {
      const target = this.target();
      const el = this.dialog().nativeElement;
      if (target && !el.open) {
        this.error.set(null);
        this.form.reset({
          note: '',
          trackingNumber: this.order().trackingNumber ?? '',
          paid: toMoneyInput(this.order().totalCents),
          dueDate: '',
        });
        el.showModal();
      } else if (!target && el.open) {
        el.close();
      }
    });
  }

  protected amountLeft(): string {
    const r = this.remaining();
    return r == null ? '' : formatCents(Math.max(0, r));
  }

  protected submit(): void {
    const target = this.target();
    if (!target) return;
    const v = this.form.getRawValue();
    if (this.destructive() && !v.note.trim()) {
      this.error.set('Indiquez la raison.');
      return;
    }
    let paidCents: number | null = null;
    let dueDate: string | null = null;
    if (this.canBeCredit()) {
      paidCents = parseMoney(v.paid);
      if (paidCents == null || paidCents > this.order().totalCents) {
        this.error.set('Montant reçu non valide (entre 0 et le total).');
        return;
      }
      if (paidCents < this.order().totalCents) {
        dueDate = v.dueDate || null;
      }
    }
    this.saving.set(true);
    this.error.set(null);
    this.api
      .changeStatus(this.order().id, {
        status: target,
        note: v.note.trim() || null,
        trackingNumber: target === 'SHIPPED' ? v.trackingNumber.trim() || null : null,
        paidCents,
        dueDate,
      })
      .subscribe({
        next: (o) => {
          this.saving.set(false);
          this.done.emit(o);
        },
        error: (err) => {
          this.saving.set(false);
          this.error.set(errorMessage(err, ORDER_ERRORS));
        },
      });
  }
}
