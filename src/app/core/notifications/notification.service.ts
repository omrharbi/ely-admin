import { HttpClient } from '@angular/common/http';
import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { apiUrl } from '../http/api-url';
import { AppNotification, NotificationPage } from './notification.models';

const POLL_MS = 60_000;
const LIST_SIZE = 8;

/** The bell: unread count + last notifications, refreshed every minute while the tab is visible. */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);

  readonly unreadCount = signal(0);
  readonly items = signal<AppNotification[]>([]);
  readonly loaded = signal(false);

  private timer?: ReturnType<typeof setInterval>;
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

  private stop(): void {
    clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.unreadCount.set(0);
    this.items.set([]);
    this.loaded.set(false);
  }
}
