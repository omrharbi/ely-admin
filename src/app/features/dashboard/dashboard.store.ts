import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { errorMessage } from '../../core/http/api-error';
import { AuthService } from '../../core/auth/auth.service';
import { DashboardApi } from './dashboard.api';
import {
  CreditTotals,
  LocationOption,
  OrderLine,
  Page,
  StatsOverview,
  StockLine,
  ToDoCounts,
} from './dashboard.models';

/** One block of the page: loading, its data, or the error to show in its place. */
export interface Block<T> {
  loading: boolean;
  data: T | null;
  error: string | null;
}

const idle = <T>(): Block<T> => ({ loading: true, data: null, error: null });

/** State of the dashboard page. Each block loads on its own: one failing call never blanks the page. */
@Injectable()
export class DashboardStore {
  private readonly api = inject(DashboardApi);
  private readonly auth = inject(AuthService);
  private readonly subs = new Subscription();

  readonly locations = signal<LocationOption[]>([]);
  readonly locationId = signal<string | undefined>(undefined);

  readonly overview = signal<Block<StatsOverview>>(idle());
  readonly lowStock = signal<Block<Page<StockLine>>>(idle());
  readonly orders = signal<Block<Page<OrderLine>>>(idle());
  readonly toDo = signal<Block<ToDoCounts>>(idle());
  readonly credit = signal<Block<CreditTotals>>(idle());

  constructor() {
    inject(DestroyRef).onDestroy(() => this.subs.unsubscribe());
  }

  init(): void {
    this.subs.add(this.api.locations().subscribe({ next: (l) => this.locations.set(l) }));
    this.load(this.toDo, this.api.toDo());
    this.load(this.credit, this.api.credit());
    this.loadForLocation();
  }

  selectLocation(id: string | undefined): void {
    this.locationId.set(id || undefined);
    this.loadForLocation();
  }

  /** Blocks that follow the garage filter. Sales figures are for ADMIN only. */
  private loadForLocation(): void {
    const id = this.locationId();
    if (this.auth.isAdmin()) {
      this.load(this.overview, this.api.overview(id));
    }
    this.load(this.lowStock, this.api.lowStock(id));
    this.load(this.orders, this.api.recentOrders(id));
  }

  private load<T>(target: ReturnType<typeof signal<Block<T>>>, source: Observable<T>): void {
    target.update((b) => ({ ...b, loading: true, error: null }));
    this.subs.add(
      source.subscribe({
        next: (data) => target.set({ loading: false, data, error: null }),
        error: (err) => target.set({ loading: false, data: null, error: errorMessage(err) }),
      }),
    );
  }
}
