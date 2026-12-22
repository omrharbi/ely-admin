import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** One figure card: label, big value, unit and a small line under it. */
@Component({
  selector: 'app-kpi-card',
  template: `
    <p class="label">{{ label() }}</p>
    @if (loading()) {
      <span class="skeleton value-skeleton"></span>
      <span class="skeleton hint-skeleton"></span>
    } @else {
      <p class="value num">
        {{ value() }}
        @if (unit()) {
          <span class="unit">{{ unit() }}</span>
        }
      </p>
      <p class="hint" [class.danger]="tone() === 'danger'" [class.ok]="tone() === 'ok'">
        {{ hint() }}
      </p>
    }
  `,
  styles: `
    :host {
      display: block;
      padding: 16px;
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
    }
    p {
      margin: 0;
    }
    .label {
      color: var(--muted);
    }
    .value {
      margin: 6px 0 4px;
      font: 800 26px/1.15 var(--font-display);
      letter-spacing: -0.02em;
    }
    .unit {
      color: var(--muted);
      font: 600 13px var(--font-body);
      letter-spacing: 0;
    }
    .hint {
      color: var(--muted);
      font-size: 12px;
    }
    .hint.danger {
      color: var(--red);
    }
    .hint.ok {
      color: var(--green);
    }
    .value-skeleton {
      width: 60%;
      height: 26px;
      margin: 8px 0 8px;
    }
    .hint-skeleton {
      width: 40%;
      height: 12px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KpiCard {
  readonly label = input.required<string>();
  readonly value = input<string>('');
  readonly unit = input<string>('');
  readonly hint = input<string>('');
  readonly tone = input<'default' | 'danger' | 'ok'>('default');
  readonly loading = input(false);
}
