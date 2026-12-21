import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Icon } from '../../shared/icon/icon';
import { environment } from '../../../environments/environment';

/** Step 1: greeting only. Step 2 brings the KPIs, stock alerts and notifications. */
@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink, Icon],
  template: `
    <header class="page-header">
      <div>
        <p class="eyebrow">{{ brand.short }} {{ brand.name }}</p>
        <h1>Bonjour {{ firstName() }}</h1>
        <p class="subtitle">Vue d'ensemble des opérations du jour.</p>
      </div>
    </header>

    <section class="card empty">
      <app-icon name="chart" [size]="28" />
      <h2>Le tableau de bord arrive à l'étape suivante</h2>
      <p>Chiffre d'affaires du jour, alertes de stock et dernières commandes s'afficheront ici.</p>
      <a class="btn btn-secondary" routerLink="/orders">Voir les commandes</a>
    </section>
  `,
  styles: `
    .empty {
      display: grid;
      justify-items: center;
      gap: 8px;
      padding: 48px 24px;
      text-align: center;
      app-icon {
        color: var(--muted);
      }
      h2 {
        font-size: 17px;
      }
      p {
        max-width: 420px;
        margin: 0 0 8px;
        color: var(--muted);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPage {
  protected readonly brand = environment.brand;
  private readonly auth = inject(AuthService);
  protected readonly firstName = computed(() => this.auth.user()?.fullName.split(' ')[0] ?? '');
}
