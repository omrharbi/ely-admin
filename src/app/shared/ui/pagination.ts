import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { formatCount } from '../format/money';

/** "21–40 sur 187" with previous / next. page starts at 0. */
@Component({
  selector: 'app-pagination',
  template: `
    @if (total() > 0) {
      <span class="range">{{ range() }}</span>
      <div class="buttons">
        <button
          type="button"
          class="btn btn-secondary"
          [disabled]="page() === 0"
          (click)="pageChange.emit(page() - 1)"
        >
          ← Précédent
        </button>
        <button
          type="button"
          class="btn btn-secondary"
          [disabled]="page() + 1 >= totalPages()"
          (click)="pageChange.emit(page() + 1)"
        >
          Suivant →
        </button>
      </div>
    }
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 0 4px;
    }
    .range {
      color: var(--muted);
    }
    .buttons {
      display: flex;
      gap: 8px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Pagination {
  readonly page = input(0);
  readonly size = input(20);
  readonly total = input(0);
  readonly totalPages = input(0);
  readonly pageChange = output<number>();

  protected readonly range = computed(() => {
    const from = this.page() * this.size() + 1;
    const to = Math.min(this.total(), from + this.size() - 1);
    return `${formatCount(from)}–${formatCount(to)} sur ${formatCount(this.total())}`;
  });
}
