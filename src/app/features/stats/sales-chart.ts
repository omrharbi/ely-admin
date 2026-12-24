import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { formatCents, formatCount } from '../../shared/format/money';
import { StatsPeriod, StatsPoint } from './stats.api';

const DAY = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const MONTH = new Intl.DateTimeFormat('fr-FR', { month: 'short', year: '2-digit' });

/**
 * Revenue per day / week / month as bars (one series, one axis). Hovering a bar shows
 * revenue, profit and number of sales. Graphite bars, the hovered one in the brand yellow.
 */
@Component({
  selector: 'app-sales-chart',
  template: `
    @if (points().length === 0) {
      <p class="empty">Aucune vente sur cette période.</p>
    } @else {
      <div class="chart" role="img" [attr.aria-label]="summary()">
        <div class="axis">
          @for (t of ticks(); track t.value) {
            <span [style.bottom.%]="t.pct">{{ t.label }}</span>
          }
        </div>
        <div class="plot">
          @for (t of ticks(); track t.value) {
            <i class="grid" [style.bottom.%]="t.pct"></i>
          }
          <div class="bars">
            @for (p of points(); track p.start; let i = $index) {
              <button
                type="button"
                class="bar-slot"
                (mouseenter)="hover.set(i)"
                (mouseleave)="hover.set(null)"
                (focus)="hover.set(i)"
                (blur)="hover.set(null)"
                [attr.aria-label]="label(p) + ' : ' + money(p.revenueCents) + ' MAD'"
              >
                <span
                  class="bar"
                  [class.on]="hover() === i"
                  [style.height.%]="pct(p.revenueCents)"
                ></span>
              </button>
            }
          </div>
          @if (hovered(); as h) {
            <div class="tip" [style.left.%]="h.left">
              <strong>{{ label(h.point) }}</strong>
              <span>CA {{ money(h.point.revenueCents) }} MAD</span>
              <span>Bénéfice {{ money(h.point.profitCents) }} MAD</span>
              <span
                >{{ count(h.point.salesCount) }} vente{{ h.point.salesCount > 1 ? 's' : '' }}</span
              >
            </div>
          }
        </div>
        <div></div>
        <div class="x">
          @for (p of points(); track p.start; let i = $index) {
            <span>{{ i % labelEvery() === 0 ? label(p) : '' }}</span>
          }
        </div>
      </div>
    }
  `,
  styles: `
    .empty {
      margin: 0;
      padding: 40px 0;
      color: var(--muted);
      text-align: center;
    }
    .chart {
      display: grid;
      min-width: 0;
      grid-template-columns: 64px minmax(0, 1fr);
      grid-template-rows: 240px auto;
    }
    .axis {
      position: relative;
      span {
        position: absolute;
        right: 8px;
        transform: translateY(50%);
        color: var(--muted);
        font-size: 11px;
        font-variant-numeric: tabular-nums;
      }
    }
    .plot {
      position: relative;
    }
    .grid {
      position: absolute;
      right: 0;
      left: 0;
      border-top: 1px solid var(--line);
    }
    .bars {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: flex-end;
      gap: 2px;
    }
    .bar-slot {
      display: flex;
      flex: 1;
      align-items: flex-end;
      justify-content: center;
      height: 100%;
      padding: 0;
      border: 0;
      background: transparent;
      cursor: default;
    }
    .bar {
      width: min(100%, 28px);
      min-height: 2px;
      border-radius: 4px 4px 0 0;
      background: var(--ink);
      opacity: 0.85;
      transition: background-color 100ms ease-out;
    }
    .bar.on {
      background: var(--brand);
      opacity: 1;
    }
    .tip {
      position: absolute;
      top: 0;
      z-index: 2;
      display: grid;
      gap: 2px;
      min-width: 170px;
      padding: 8px 10px;
      border: 1px solid var(--line);
      border-radius: var(--radius);
      background: var(--surface);
      box-shadow: var(--shadow-lg);
      font-size: 12px;
      font-variant-numeric: tabular-nums;
      transform: translateX(-50%);
      pointer-events: none;
    }
    .x {
      display: flex;
      overflow: hidden;
      gap: 2px;
      padding-top: 6px;
      span {
        flex: 1;
        overflow: visible;
        color: var(--muted);
        font-size: 11px;
        text-align: center;
        white-space: nowrap;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SalesChart {
  readonly points = input<StatsPoint[]>([]);
  readonly period = input<StatsPeriod>('DAY');

  protected readonly hover = signal<number | null>(null);
  protected readonly money = (c: number) => formatCents(c);
  protected readonly count = formatCount;

  /** Round top of the scale (1, 2, 2.5, 5 × 10ⁿ MAD) so the grid lines read cleanly. */
  private readonly max = computed(() => {
    const top = Math.max(...this.points().map((p) => p.revenueCents), 1) / 100;
    const pow = 10 ** Math.floor(Math.log10(top));
    const step = [1, 2, 2.5, 5, 10].find((s) => s * pow >= top)! * pow;
    return step * 100;
  });

  protected readonly ticks = computed(() =>
    [0, 0.25, 0.5, 0.75, 1].map((f) => {
      const value = this.max() * f;
      const mad = value / 100;
      return {
        value,
        pct: f * 100,
        label: mad >= 1000 ? `${formatCount(mad / 1000)} k` : formatCount(mad),
      };
    }),
  );

  protected readonly labelEvery = computed(() => Math.max(1, Math.ceil(this.points().length / 10)));

  protected readonly hovered = computed(() => {
    const i = this.hover();
    const pts = this.points();
    if (i === null || !pts[i]) return null;
    const left = Math.min(85, Math.max(15, ((i + 0.5) / pts.length) * 100));
    return { point: pts[i], left };
  });

  protected readonly summary = computed(() => {
    const total = this.points().reduce((s, p) => s + p.revenueCents, 0);
    return `Chiffre d'affaires par période, total ${formatCents(total)} MAD`;
  });

  protected pct(cents: number): number {
    return (cents / this.max()) * 100;
  }

  protected label(p: StatsPoint): string {
    const d = new Date(p.start + 'T00:00:00');
    return this.period() === 'MONTH' || this.period() === 'YEAR' ? MONTH.format(d) : DAY.format(d);
  }
}
