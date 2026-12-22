import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppNotification } from './notification.models';
import { NotificationService } from './notification.service';

const item = (id: string, read: boolean): AppNotification => ({
  id,
  type: 'NEW_ORDER',
  title: 't',
  message: 'm',
  orderId: null,
  productId: null,
  locationId: null,
  read,
  createdAt: new Date().toISOString(),
});

describe('NotificationService', () => {
  let service: NotificationService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(NotificationService);
    http = TestBed.inject(HttpTestingController);
    service.refresh();
    http
      .expectOne((r) => r.url === '/api/admin/notifications')
      .flush({
        unreadCount: 2,
        notifications: {
          content: [item('a', false), item('b', false)],
          page: 0,
          size: 8,
          totalElements: 2,
          totalPages: 1,
        },
      });
  });

  it('loads the count and the list', () => {
    expect(service.unreadCount()).toBe(2);
    expect(service.items().length).toBe(2);
  });

  it('marks one as read right away and tells the backend', () => {
    service.markRead(service.items()[0]);
    expect(service.unreadCount()).toBe(1);
    expect(service.items()[0].read).toBe(true);
    http.expectOne('/api/admin/notifications/a/read').flush({});
  });

  it('marks everything as read', () => {
    service.markAllRead();
    expect(service.unreadCount()).toBe(0);
    expect(service.items().every((n) => n.read)).toBe(true);
    http.expectOne('/api/admin/notifications/read-all').flush({ updated: 2 });
  });
});
