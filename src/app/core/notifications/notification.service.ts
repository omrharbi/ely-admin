import { HttpClient } from '@angular/common/http';
import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { ToastService } from '../../shared/ui/toast.service';
import { AuthService } from '../auth/auth.service';
import { apiUrl } from '../http/api-url';
import { AppNotification, NotificationPage } from './notification.models';

const POLL_MS = 60_000;
const LIST_SIZE = 8;
const RETRY_MIN_MS = 5_000;
const RETRY_MAX_MS = 60_000;

/**
 * The bell: unread count + last notifications. New ones arrive at once over a live connection
 * (Server-Sent Events); the refresh every minute while the tab is visible stays as a fallback.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly unreadCount = signal(0);
  readonly items = signal<AppNotification[]>([]);
  readonly loaded = signal(false);

  /** True while the live connection is open (shown nowhere yet, handy for debugging). */
  readonly live = signal(false);

  private timer?: ReturnType<typeof setInterval>;
  private source?: EventSource;
  private retryTimer?: ReturnType<typeof setTimeout>;
  private retryMs = RETRY_MIN_MS;
  private running = false;
  private readonly onVisibility = () => {
    if (document.visibilityState === 'visible') {
      this.refresh();
    }
  };

  /** Called by the shell while someone is logged in; stops on its own when the shell is destroyed. */
  start(destroyRef: DestroyRef): void {
    this.refresh();
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        this.refresh();
      }
    }, POLL_MS);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.running = true;
    this.connect();
    destroyRef.onDestroy(() => this.stop());
  }

  refresh(): void {
    this.http
      .get<NotificationPage>(apiUrl('/api/admin/notifications'), {
        params: { size: LIST_SIZE },
      })
      .subscribe({
        next: (page) => {
          this.unreadCount.set(page.unreadCount);
          this.items.set(page.notifications.content);
          this.loaded.set(true);
        },
        error: () => this.loaded.set(true),
      });
  }

  markRead(item: AppNotification): void {
    if (item.read) {
      return;
    }
    this.items.update((list) => list.map((n) => (n.id === item.id ? { ...n, read: true } : n)));
    this.unreadCount.update((c) => Math.max(0, c - 1));
    this.http
      .post(apiUrl(`/api/admin/notifications/${item.id}/read`), {})
      .subscribe({ error: () => this.refresh() });
  }

  markAllRead(): void {
    this.items.update((list) => list.map((n) => ({ ...n, read: true })));
    this.unreadCount.set(0);
    this.http
      .post(apiUrl('/api/admin/notifications/read-all'), {})
      .subscribe({ error: () => this.refresh() });
  }

  /** A notification pushed by the server: on top of the list, counted, and a toast. */
  receive(item: AppNotification): void {
    if (this.items().some((n) => n.id === item.id)) {
      return;
    }
    this.items.update((list) => [item, ...list].slice(0, LIST_SIZE));
    this.unreadCount.update((c) => c + 1);
    this.toast.ok(item.title);
  }

  private connect(): void {
    const token = this.auth.token();
    if (!this.running || !token || typeof EventSource === 'undefined') {
      return;
    }
    const url = `${apiUrl('/api/admin/notifications/stream')}?access_token=${encodeURIComponent(token)}`;
    const source = new EventSource(url);
    this.source = source;
    source.addEventListener('ready', () => {
      this.live.set(true);
      this.retryMs = RETRY_MIN_MS;
    });
    source.addEventListener('notification', (e) => {
      try {
        this.receive(JSON.parse((e as MessageEvent<string>).data) as AppNotification);
      } catch {
        this.refresh();
      }
    });
    source.onerror = () => {
      // Server restarted, token expired, network gone: close and try again a bit later,
      // with the token of that moment (the browser's own retry would reuse the old URL).
      source.close();
      this.live.set(false);
      clearTimeout(this.retryTimer);
      this.retryTimer = setTimeout(() => this.connect(), this.retryMs);
      this.retryMs = Math.min(this.retryMs * 2, RETRY_MAX_MS);
    };
  }

  private stop(): void {
    this.running = false;
    this.source?.close();
    this.source = undefined;
    this.live.set(false);
    clearTimeout(this.retryTimer);
    clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.unreadCount.set(0);
    this.items.set([]);
    this.loaded.set(false);
  }
}
