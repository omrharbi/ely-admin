import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { errorMessage } from '../../core/http/api-error';
import { formatCount } from '../../shared/format/money';
import { Icon } from '../../shared/icon/icon';
import { ArchiveButton } from '../archive/archive-button';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog';
import { ToastService } from '../../shared/ui/toast.service';
import { StockApi } from './stock.api';
import { STOCK_ERRORS } from './stock.labels';
import { Location, LocationRequest } from './stock.models';

/** ADMIN: garages / depots holding stock. */
@Component({
  selector: 'app-locations-page',
  imports: [ReactiveFormsModule, RouterLink, Icon, ConfirmDialog, ArchiveButton],
  templateUrl: './locations.page.html',
  styleUrl: './locations.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LocationsPage implements OnInit {
  private readonly api = inject(StockApi);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly count = formatCount;

  protected readonly locations = signal<Location[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  private readonly fields = () =>
    this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(80)]],
      city: ['', Validators.maxLength(80)],
      address: ['', Validators.maxLength(300)],
    });

  protected readonly addForm = this.fields();
  protected readonly adding = signal(false);
  protected readonly addError = signal<string | null>(null);

  protected readonly editingId = signal<string | null>(null);
  protected readonly editForm = this.fields();
  protected readonly editError = signal<string | null>(null);
  protected readonly busyId = signal<string | null>(null);

  protected readonly toDisable = signal<Location | null>(null);

  ngOnInit(): void {
    this.reload();
  }

  protected place(l: Location): string {
    return [l.city, l.address].filter((x) => !!x).join(' · ') || '—';
  }

  protected add(): void {
    if (this.addForm.invalid) {
      this.addForm.markAllAsTouched();
      return;
    }
    this.adding.set(true);
    this.addError.set(null);
    this.api
      .createLocation(this.body(this.addForm.getRawValue(), true))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (l) => {
          this.adding.set(false);
          this.addForm.reset();
          this.toast.ok(`Garage « ${l.name} » ajouté`);
          this.reload();
        },
        error: (err) => {
          this.adding.set(false);
          this.addError.set(errorMessage(err, STOCK_ERRORS));
        },
      });
  }

  protected startEdit(l: Location): void {
    this.editingId.set(l.id);
    this.editError.set(null);
    this.editForm.reset({ name: l.name, city: l.city ?? '', address: l.address ?? '' });
  }

  protected saveEdit(l: Location): void {
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }
    this.run(
      l,
      this.api.updateLocation(l.id, this.body(this.editForm.getRawValue(), l.active)),
      'Garage enregistré',
      (msg) => this.editError.set(msg),
    );
  }

  protected makeDefault(l: Location): void {
    this.run(l, this.api.makeDefault(l.id), `« ${l.name} » est le garage par défaut`);
  }

  protected setActive(l: Location, active: boolean): void {
    this.toDisable.set(null);
    this.run(
      l,
      this.api.updateLocation(l.id, { name: l.name, city: l.city, address: l.address, active }),
      active ? `« ${l.name} » réactivé` : `« ${l.name} » désactivé`,
    );
  }

  private run(
    l: Location,
    call: Observable<Location>,
    message: string,
    onError?: (msg: string) => void,
  ): void {
    this.busyId.set(l.id);
    call.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.busyId.set(null);
        this.editingId.set(null);
        this.toast.ok(message);
        this.reload();
      },
      error: (err) => {
        this.busyId.set(null);
        const msg = errorMessage(err, STOCK_ERRORS);
        if (onError) {
          onError(msg);
        } else {
          this.toast.error(msg);
        }
      },
    });
  }

  private body(
    v: { name: string; city: string; address: string },
    active: boolean,
  ): LocationRequest {
    return {
      name: v.name.trim(),
      city: v.city.trim() || null,
      address: v.address.trim() || null,
      active,
    };
  }

  /** Sent to the archive from its row. */
  protected removed(id: string): void {
    this.locations.update((list) => list.filter((x) => x.id !== id));
  }

  private reload(): void {
    this.api
      .locations(true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.locations.set(list);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(errorMessage(err));
          this.loading.set(false);
        },
      });
  }
}
