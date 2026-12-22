import { Page } from '../http/page';

export type NotificationType = 'NEW_ORDER' | 'RECEIPT_UPLOADED' | 'LOW_STOCK';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  orderId: string | null;
  productId: string | null;
  locationId: string | null;
  read: boolean;
  createdAt: string;
}

/** GET /api/admin/notifications */
export interface NotificationPage {
  unreadCount: number;
  notifications: Page<AppNotification>;
}
