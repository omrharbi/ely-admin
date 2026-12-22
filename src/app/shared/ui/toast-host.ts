import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Icon } from '../icon/icon';
import { ToastService } from './toast.service';

@Component({
  selector: 'app-toast-host',
  imports: [Icon],
  template: `
    <div class="stack" role="status" aria-live="polite">
      @for (t of toasts.toasts(); track t.id) {
        <div class="toast" [class.danger]="t.tone === 'danger'">
          <app-icon [name]="t.tone === 'danger' ? 'alert' : 'check'" />
          <span>{{ t.text }}</span>
          <button type="button" (click)="toasts.dismiss(t.id)" aria-label="Fermer">
            <app-icon name="close" [size]="14" />
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    .stack {
      position: fixed;
      right: 20px;
      bottom: 20px;
      z-index: 50;
      display: grid;
      gap: 8px;
    }
    .toast {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 260px;
      max-width: 380px;
      padding: 10px 10px 10px 14px;
      border-radius: var(--radius);
      background: var(--nav);
      color: #fff;
      box-shadow: var(--shadow-lg);
      animation: in 160ms ease-out;
      app-icon {
        color: #4cc38a;
      }
    }
    .toast.danger app-icon:first-child {
      color: #ff8a80;
    }
    span {
      flex: 1;
    }
    button {
      display: grid;
      place-items: center;
      width: 26px;
      height: 26px;
      border: 0;
      border-radius: var(--radius-sm);
      background: transparent;
      color: #c4c8cd;
      cursor: pointer;
    }
    @keyframes in {
      from {
        opacity: 0;
        transform: translateY(6px);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastHost {
  protected readonly toasts = inject(ToastService);
}
