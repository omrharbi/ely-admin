import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AppNotification, NotificationType } from '../core/notifications/notification.models';
import { NotificationService } from '../core/notifications/notification.service';
import { Icon } from '../shared/icon/icon';
import { IconName } from '../shared/icon/icons';
import { RelativeTimePipe } from '../shared/format/relative-time';

const TYPE_ICON: Record<NotificationType, IconName> = {
  NEW_ORDER: 'receipt',
  RECEIPT_UPLOADED: 'wallet',
  LOW_STOCK: 'boxes',
};

@Component({
  selector: 'app-notification-bell',
  imports: [Icon, RelativeTimePipe],
  templateUrl: './notification-bell.html',
  styleUrl: './notification-bell.scss',
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'open.set(false)',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationBell {
  protected readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);

  protected readonly open = signal(false);
  protected readonly icon = TYPE_ICON;

  protected toggle(): void {
    this.open.update((o) => !o);
    if (this.open()) {
      this.notifications.refresh();
    }
  }

  protected select(item: AppNotification): void {
    this.notifications.markRead(item);
    this.open.set(false);
    // Order / stock pages come in the next steps: open the list for now.
    this.router.navigate([item.type === 'LOW_STOCK' ? '/stock' : '/orders']);
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }
}
