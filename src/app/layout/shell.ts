import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { NotificationService } from '../core/notifications/notification.service';
import { ToastHost } from '../shared/ui/toast-host';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';

/** Logged-in frame: side menu + top bar + the page. Below 1024px the menu becomes a drawer. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, Sidebar, Topbar, ToastHost],
  template: `
    <app-sidebar class="sidebar" [class.open]="drawerOpen()" (navigate)="drawerOpen.set(false)" />
    @if (drawerOpen()) {
      <div class="scrim" (click)="drawerOpen.set(false)" aria-hidden="true"></div>
    }
    <div class="main">
      <app-topbar [heading]="heading()" (menu)="drawerOpen.set(true)" />
      <main class="content" id="content">
        <router-outlet />
      </main>
    </div>
    <app-toast-host />
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
      min-height: 100vh;
    }
    .sidebar {
      position: sticky;
      top: 0;
      height: 100vh;
    }
    .main {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .content {
      flex: 1;
      width: 100%;
      max-width: 1440px;
      padding: 24px;
    }
    .scrim {
      position: fixed;
      inset: 0;
      z-index: 19;
      background: rgb(17 19 23 / 45%);
    }
    @media (max-width: 1024px) {
      :host {
        grid-template-columns: minmax(0, 1fr);
      }
      .sidebar {
        position: fixed;
        inset: 0 auto 0 0;
        z-index: 20;
        width: var(--sidebar-width);
        transform: translateX(-100%);
        transition: transform 200ms ease-out;
      }
      .sidebar.open {
        transform: none;
      }
      .content {
        padding: 16px;
      }
    }
  `,
  host: { '(document:keydown.escape)': 'drawerOpen.set(false)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Shell {
  private readonly router = inject(Router);
  protected readonly drawerOpen = signal(false);

  constructor() {
    inject(NotificationService).start(inject(DestroyRef));
  }

  /** data.heading of the deepest active route. */
  protected readonly heading = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      startWith(null),
      map(() => {
        let r = this.router.routerState.snapshot.root;
        while (r.firstChild) {
          r = r.firstChild;
        }
        return (r.data['heading'] as string | undefined) ?? '';
      }),
    ),
    { initialValue: '' },
  );
}
