import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { computed } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuthService } from '../../core/auth/auth.service';
import { ToastService } from '../../shared/ui/toast.service';
import { NewSalePage } from './new-sale.page';
import { OrdersApi } from './orders.api';

describe('OrdersApi', () => {
  it('sends the filters that are set (unpaid as a flag)', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const api = TestBed.inject(OrdersApi);
    const http = TestBed.inject(HttpTestingController);
    api.list({ status: 'DELIVERED', unpaid: true, q: 'ELY-2026' }).subscribe();
    const req = http.expectOne((r) => r.url === '/api/admin/orders');
    expect(req.request.params.get('status')).toBe('DELIVERED');
    expect(req.request.params.get('unpaid')).toBe('true');
    expect(req.request.params.get('q')).toBe('ELY-2026');
    expect(req.request.params.has('channel')).toBe(false);
  });
});

describe('NewSalePage', () => {
  let http: HttpTestingController;

  function create(admin: boolean) {
    TestBed.configureTestingModule({
      imports: [NewSalePage],
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { isAdmin: computed(() => admin) } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(NewSalePage);
    fixture.detectChanges();
    http
      .expectOne((r) => r.url === '/api/admin/locations')
      .flush([{ id: 'g1', name: 'Oujda', isDefault: true, active: true }]);
    return fixture.componentInstance as unknown as Record<string, any>;
  }

  const hit = {
    productId: 'p1',
    name: 'Pneu',
    brand: 'Michelin',
    reference: null,
    priceCents: 95000,
    available: 3,
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('keeps "paid now" equal to the total until the user types an amount', () => {
    const page = create(false);
    page['add'](hit);
    page['add'](hit);
    expect(page['total']()).toBe(190000);
    expect(page['form'].controls.paid.value).toBe('1900,00');
    expect(page['remaining']()).toBe(0);
  });

  it('sends a credit sale: paid now, catalogue price untouched, ICE for a company', () => {
    const page = create(true);
    page['add'](hit);
    page['form'].patchValue({
      fullName: 'Garage Atlas',
      phone: '0661234567',
      city: 'Oujda',
      buyerType: 'COMPANY',
      ice: '001525874000071',
    });
    page['form'].controls.paid.setValue('500');
    page['onPaidInput']();
    page['submit']();
    const req = http.expectOne((r) => r.url === '/api/admin/orders' && r.method === 'POST');
    expect(req.request.body.items).toEqual([
      { productId: 'p1', quantity: 1, unitPriceCents: null },
    ]);
    expect(req.request.body.paidNowCents).toBe(50000);
    expect(req.request.body.buyer).toEqual({ type: 'COMPANY', cin: null, ice: '001525874000071' });
    expect(req.request.body.locationId).toBe('g1');
    expect(TestBed.inject(ToastService)).toBeTruthy();
  });

  it('refuses to send without any product', () => {
    const page = create(false);
    page['form'].patchValue({ fullName: 'A', phone: '0661234567', city: 'Oujda' });
    page['submit']();
    expect(page['error']()).toBe('Ajoutez au moins un article.');
    http.expectNone((r) => r.method === 'POST');
  });
});
