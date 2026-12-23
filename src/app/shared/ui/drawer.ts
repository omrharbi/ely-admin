import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  input,
  output,
  viewChild,
} from '@angular/core';
import { Icon } from '../icon/icon';

/** Side panel (modal) for working on one item without leaving the list. Escape or ✕ closes it. */
@Component({
  selector: 'app-drawer',
  imports: [Icon],
  template: `
    <dialog
      #dialog
      class="drawer"
      (close)="closed.emit()"
      (click)="onBackdrop($event)"
      [attr.aria-label]="heading()"
    >
      <header>
        <div>
          <h2>{{ heading() }}</h2>
          @if (subheading()) {
            <p>{{ subheading() }}</p>
          }
        </div>
        <button
          type="button"
          class="btn btn-ghost btn-icon"
          (click)="dialog.close()"
          aria-label="Fermer"
        >
          <app-icon name="close" />
        </button>
      </header>
      <div class="body"><ng-content /></div>
    </dialog>
  `,
  styles: `
    .drawer {
      width: min(560px, 100vw);
      max-width: 100vw;
      height: 100vh;
      max-height: 100vh;
      margin: 0 0 0 auto;
      padding: 0;
      border: 0;
      background: var(--bg);
      color: var(--ink);
      box-shadow: var(--shadow-lg);
    }
    .drawer[open] {
      display: flex;
      flex-direction: column;
      animation: slide 200ms ease-out;
    }
    .drawer::backdrop {
      background: rgb(17 19 23 / 45%);
    }
    header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      padding: 18px 20px;
      background: var(--surface);
      border-bottom: 1px solid var(--line);
    }
    h2 {
      font-size: 18px;
    }
    header p {
      margin: 2px 0 0;
      color: var(--muted);
    }
    .body {
      flex: 1;
      overflow-y: auto;
      padding: 18px 20px 28px;
    }
    @keyframes slide {
      from {
        transform: translateX(24px);
        opacity: 0;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Drawer {
  readonly open = input(false);
  readonly heading = input('');
  readonly subheading = input('');
  readonly closed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const el = this.dialog().nativeElement;
      if (this.open() && !el.open) {
        el.showModal();
      } else if (!this.open() && el.open) {
        el.close();
      }
    });
  }

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.dialog().nativeElement.close();
    }
  }
}
