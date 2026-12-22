import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { ThemeService } from '../core/theme/theme.service';
import { Icon } from '../shared/icon/icon';
import { NotificationBell } from './notification-bell';

@Component({
  selector: 'app-topbar',
  imports: [Icon, NotificationBell],
  template: `
    <button
      type="button"
      class="btn btn-ghost btn-icon menu"
      (click)="menu.emit()"
      aria-label="Ouvrir le menu"
    >
      <app-icon name="menu" />
    </button>
    <p class="title">{{ heading() }}</p>
    <span class="spacer"></span>
    <app-notification-bell />
    <button
      type="button"
      class="btn btn-ghost btn-icon"
      (click)="theme.toggle()"
      [attr.aria-label]="
        theme.theme() === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'
      "
      [title]="theme.theme() === 'dark' ? 'Mode clair' : 'Mode sombre'"
    >
      <app-icon [name]="theme.theme() === 'dark' ? 'sun' : 'moon'" />
    </button>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 12px;
      height: var(--topbar-height);
      padding: 0 24px;
      background: var(--surface);
      border-bottom: 1px solid var(--line);
    }
    .title {
      margin: 0;
      font: 700 17px var(--font-display);
      letter-spacing: -0.01em;
    }
    .spacer {
      flex: 1;
    }
    .menu {
      display: none;
      margin-left: -8px;
    }
    @media (max-width: 1024px) {
      :host {
        padding: 0 16px;
      }
      .menu {
        display: inline-flex;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Topbar {
  protected readonly theme = inject(ThemeService);
  readonly heading = input('');
  readonly menu = output<void>();
}
