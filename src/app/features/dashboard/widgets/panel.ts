import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Card with a title, an optional "Voir tout" link, and the loading / error / empty states of its content. */
@Component({
  selector: 'app-panel',
  imports: [RouterLink],
  template: `
    <header>
      <h2>{{ heading() }}</h2>
      @if (link()) {
        <a class="btn btn-secondary" [routerLink]="link()" [queryParams]="linkParams()"
          >Voir tout →</a
        >
      }
    </header>
    @if (loading()) {
      <div class="state">
        @for (row of [1, 2, 3]; track row) {
          <span class="skeleton line"></span>
        }
      </div>
    } @else if (error()) {
      <p class="state error" role="alert">{{ error() }}</p>
    } @else if (empty()) {
      <p class="state muted">{{ emptyText() }}</p>
    } @else {
      <ng-content />
    }
  `,
  styles: `
    :host {
      display: block;
      padding: 18px 18px 8px;
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
    }
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 14px;
    }
    h2 {
      font-size: 16px;
      font-weight: 700;
    }
    .state {
      margin: 0;
      padding: 8px 0 18px;
    }
    .line {
      height: 18px;
      margin-bottom: 14px;
    }
    .error {
      color: var(--red);
    }
    .muted {
      color: var(--muted);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Panel {
  readonly heading = input.required<string>();
  readonly link = input<string | null>(null);
  readonly linkParams = input<Record<string, string | boolean> | null>(null);
  readonly loading = input(false);
  readonly error = input<string | null>(null);
  readonly empty = input(false);
  readonly emptyText = input('Rien à afficher.');
}
