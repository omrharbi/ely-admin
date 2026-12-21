import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Icon } from '../../shared/icon/icon';

/** Placeholder for the menu entries built in the next steps. */
@Component({
  selector: 'app-coming-soon-page',
  imports: [RouterLink, Icon],
  template: `
    <header class="page-header">
      <h1>{{ heading }}</h1>
    </header>
    <section class="card empty">
      <app-icon name="tools" [size]="28" />
      <h2>Page en préparation</h2>
      <p>Cette section sera disponible dans une prochaine étape.</p>
      <a class="btn btn-secondary" routerLink="/">Retour au tableau de bord</a>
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
        margin: 0 0 8px;
        color: var(--muted);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComingSoonPage {
  protected readonly heading = inject(ActivatedRoute).snapshot.data['heading'] as string;
}
