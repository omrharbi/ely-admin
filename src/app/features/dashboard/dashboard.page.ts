import { ChangeDetectionStrategy, Component, computed, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { formatCents, formatCount, formatMargin } from '../../shared/format/money';
import { MoneyPipe } from '../../shared/format/money.pipe';
import { RelativeTimePipe } from '../../shared/format/relative-time';
import { ORDER_STATUS, STOCK_STATUS } from '../../shared/labels/order-labels';
import { environment } from '../../../environments/environment';
import { DashboardStore } from './dashboard.store';
import { KpiCard } from './widgets/kpi-card';
import { Panel } from './widgets/panel';

const TODAY = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink, KpiCard, Panel, MoneyPipe, RelativeTimePipe],
  providers: [DashboardStore],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPage implements OnInit {
  protected readonly store = inject(DashboardStore);
  protected readonly auth = inject(AuthService);
  protected readonly brand = environment.brand;
  protected readonly orderStatus = ORDER_STATUS;
  protected readonly stockStatus = STOCK_STATUS;

  protected readonly firstName = computed(() => this.auth.user()?.fullName.split(' ')[0] ?? '');
  protected readonly today = capitalize(TODAY.format(new Date()));

  /** The four sales cards (ADMIN). */
  protected readonly kpis = computed(() => {
    const o = this.store.overview().data;
    if (!o) {
      return [];
    }
    const sales = (n: number) => `${formatCount(n)} vente${n > 1 ? 's' : ''}`;
    const margin = formatMargin(o.todaySales.profitCents, o.todaySales.revenueCents);
    return [
      {
        label: "Chiffre d'affaires du jour",
        value: formatCents(o.todaySales.revenueCents),
        hint: sales(o.todaySales.salesCount),
      },
      {
        label: 'Bénéfice du jour',
        value: formatCents(o.todaySales.profitCents),
        hint: margin ? `Marge ${margin}` : 'Aucune vente',
      },
      {
        label: 'Cette semaine',
        value: formatCents(o.thisWeek.revenueCents),
        hint: sales(o.thisWeek.salesCount),
      },
      {
        label: 'Ce mois',
        value: formatCents(o.thisMonth.revenueCents),
        hint: `${sales(o.thisMonth.salesCount)} · bénéfice ${formatCents(o.thisMonth.profitCents)}`,
      },
    ];
  });

  ngOnInit(): void {
    this.store.init();
  }

  protected onLocation(event: Event): void {
    this.store.selectLocation((event.target as HTMLSelectElement).value);
  }
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
