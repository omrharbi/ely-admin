import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable, startWith } from 'rxjs';
import { errorMessage } from '../../core/http/api-error';
import { RelativeTimePipe } from '../../shared/format/relative-time';
import { STOCK_STATUS } from '../../shared/labels/order-labels';
import { ToastService } from '../../shared/ui/toast.service';
import { MOVEMENT_LABEL, signed, STOCK_ERRORS } from './stock.labels';
import { Location, ProductMovement, ProductStock } from './stock.models';
import { StockApi } from './stock.api';

export type StockAction = 'entry' | 'count' | 'transfer' | 'threshold';

/** Inside the drawer: one product's stock per garage, the four actions, and its last movements. */
@Component({
  selector: 'app-stock-panel',
  imports: [ReactiveFormsModule, RouterLink, RelativeTimePipe],
  templateUrl: './stock-panel.html',
  styleUrl: './stock-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StockPanel {
  readonly productId = input.required<string>();
  readonly locationId = input<string | null>(null);
  readonly locations = input<Location[]>([]);
  readonly action = input<StockAction>('entry');
  /** Something changed: the list behind refreshes. */
  readonly changed = output<void>();

  private readonly api = inject(StockApi);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly statusLabel = STOCK_STATUS;
  protected readonly movementLabel = MOVEMENT_LABEL;
  protected readonly signed = signed;

  protected readonly stock = signal<ProductStock | null>(null);
  protected readonly movements = signal<ProductMovement[]>([]);
  protected readonly loadError = signal<string | null>(null);
  protected readonly current = signal<StockAction>('entry');
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly canTransfer = computed(() => this.locations().length > 1);

  protected readonly entryForm = this.fb.group({
    locationId: ['', Validators.required],
    quantity: [1, [Validators.required, Validators.min(1), Validators.max(10000)]],
    note: ['', Validators.maxLength(300)],
  });
  protected readonly countForm = this.fb.group({
    locationId: ['', Validators.required],
    countedQuantity: [0, [Validators.required, Validators.min(0), Validators.max(100000)]],
    note: ['', [Validators.required, Validators.maxLength(300)]],
  });
  protected readonly transferForm = this.fb.group({
    fromLocationId: ['', Validators.required],
    toLocationId: ['', Validators.required],
    quantity: [1, [Validators.required, Validators.min(1), Validators.max(10000)]],
    note: ['', Validators.maxLength(300)],
  });
  protected readonly thresholdForm = this.fb.group({
    locationId: ['', Validators.required],
    lowStockThreshold: [0, [Validators.required, Validators.min(0), Validators.max(1000)]],
  });

  private readonly countValues = toSignal(this.countForm.valueChanges.pipe(startWith(null)));
  private readonly transferValues = toSignal(this.transferForm.valueChanges.pipe(startWith(null)));

  /** Line of the garage chosen in the count form, and the difference the count makes. */
  protected readonly countDiff = computed(() => {
    this.countValues();
    const v = this.countForm.getRawValue();
    const row = this.row(v.locationId);
    return row
      ? { onHand: row.quantityOnHand, diff: Number(v.countedQuantity) - row.quantityOnHand }
      : null;
  });

  protected readonly transferAvailable = computed(() => {
    this.transferValues();
    return this.row(this.transferForm.getRawValue().fromLocationId)?.available ?? null;
  });

  constructor() {
    effect(() => {
      this.current.set(this.action());
      this.load(this.productId());
    });
  }

  protected setAction(a: StockAction): void {
    this.current.set(a);
    this.error.set(null);
  }

  protected submit(): void {
    this.error.set(null);
    const id = this.productId();
    const done = (message: string) => ({
      next: () => {
        this.saving.set(false);
        this.toast.ok(message);
        this.changed.emit();
        this.load(id);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(errorMessage(err, STOCK_ERRORS));
      },
    });
    const run = (
      form: { invalid: boolean; markAllAsTouched(): void },
      call: () => Observable<unknown>,
      message: string,
    ) => {
      if (form.invalid) {
        form.markAllAsTouched();
        return;
      }
      this.saving.set(true);
      call().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(done(message));
    };

    switch (this.current()) {
      case 'entry': {
        const v = this.entryForm.getRawValue();
        run(
          this.entryForm,
          () =>
            this.api.addEntry(id, {
              ...v,
              quantity: Number(v.quantity),
              note: v.note.trim() || null,
            }),
          `Entrée de ${v.quantity} enregistrée`,
        );
        break;
      }
      case 'count': {
        const v = this.countForm.getRawValue();
        run(
          this.countForm,
          () =>
            this.api.adjust(id, {
              ...v,
              countedQuantity: Number(v.countedQuantity),
              note: v.note.trim(),
            }),
          'Inventaire enregistré',
        );
        break;
      }
      case 'transfer': {
        const v = this.transferForm.getRawValue();
        if (v.fromLocationId && v.fromLocationId === v.toLocationId) {
          this.error.set(STOCK_ERRORS['SAME_LOCATION']);
          return;
        }
        run(
          this.transferForm,
          () =>
            this.api.transfer(id, {
              ...v,
              quantity: Number(v.quantity),
              note: v.note.trim() || null,
            }),
          `Transfert de ${v.quantity} effectué`,
        );
        break;
      }
      case 'threshold': {
        const v = this.thresholdForm.getRawValue();
        run(
          this.thresholdForm,
          () => this.api.setThreshold(id, { ...v, lowStockThreshold: Number(v.lowStockThreshold) }),
          "Seuil d'alerte enregistré",
        );
        break;
      }
    }
  }

  private row(locationId: string) {
    return this.stock()?.locations.find((l) => l.locationId === locationId) ?? null;
  }

  private load(id: string): void {
    this.loadError.set(null);
    this.api
      .product(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (s) => {
          const first = this.stock() === null;
          this.stock.set(s);
          if (first) {
            this.prefill(s);
          } else {
            this.refreshDefaults();
          }
        },
        error: (err) => this.loadError.set(errorMessage(err)),
      });
    this.api
      .productMovements(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (p) => this.movements.set(p.content) });
  }

  /** Forms start on the garage the user clicked (or the first one). */
  private prefill(s: ProductStock): void {
    const loc = this.locationId() ?? s.locations[0]?.locationId ?? '';
    const other = s.locations.find((l) => l.locationId !== loc)?.locationId ?? '';
    const row = this.row(loc);
    this.entryForm.reset({ locationId: loc, quantity: 1, note: '' });
    this.countForm.reset({ locationId: loc, countedQuantity: row?.quantityOnHand ?? 0, note: '' });
    this.transferForm.reset({ fromLocationId: loc, toLocationId: other, quantity: 1, note: '' });
    this.thresholdForm.reset({ locationId: loc, lowStockThreshold: row?.lowStockThreshold ?? 0 });
  }

  /** After a save: clear the text, keep the chosen garages, show fresh figures. */
  private refreshDefaults(): void {
    const e = this.entryForm.getRawValue();
    this.entryForm.reset({ locationId: e.locationId, quantity: 1, note: '' });
    const c = this.countForm.getRawValue();
    this.countForm.reset({
      locationId: c.locationId,
      countedQuantity: this.row(c.locationId)?.quantityOnHand ?? 0,
      note: '',
    });
    const t = this.transferForm.getRawValue();
    this.transferForm.reset({ ...t, quantity: 1, note: '' });
    const th = this.thresholdForm.getRawValue();
    this.thresholdForm.reset({
      locationId: th.locationId,
      lowStockThreshold: this.row(th.locationId)?.lowStockThreshold ?? 0,
    });
  }

  protected onCountLocation(): void {
    const loc = this.countForm.controls.locationId.value;
    this.countForm.controls.countedQuantity.setValue(this.row(loc)?.quantityOnHand ?? 0);
  }

  protected onThresholdLocation(): void {
    const loc = this.thresholdForm.controls.locationId.value;
    this.thresholdForm.controls.lowStockThreshold.setValue(this.row(loc)?.lowStockThreshold ?? 0);
  }
}
