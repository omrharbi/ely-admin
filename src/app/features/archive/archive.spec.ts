import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { ArchiveApi } from './archive.api';
import { ARCHIVE_TYPES } from './archive.models';

describe('ArchiveApi', () => {
  let api: ArchiveApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(ArchiveApi);
    http = TestBed.inject(HttpTestingController);
  });

  it('"Supprimer" is a DELETE on the resource itself', () => {
    api.archive('PRODUCT', 'p1').subscribe();
    api.archive('LOCATION', 'l1').subscribe();
    api.archive('ORDER', 'o1').subscribe();
    expect(http.expectOne('/api/admin/products/p1').request.method).toBe('DELETE');
    expect(http.expectOne('/api/admin/locations/l1').request.method).toBe('DELETE');
    expect(http.expectOne('/api/admin/orders/o1').request.method).toBe('DELETE');
  });

  it('sends a customer with all his orders only when asked', () => {
    api.archive('CUSTOMER', 'c1').subscribe();
    api.archive('CUSTOMER', 'c2', true).subscribe();
    expect(http.expectOne('/api/admin/customers/c1').request.params.has('withOrders')).toBe(false);
    expect(
      http.expectOne((r) => r.url === '/api/admin/customers/c2').request.params.get('withOrders'),
    ).toBe('true');
  });

  it('restores with POST and erases for good with DELETE on the archive', () => {
    api.restore('CUSTOMER', 'c1').subscribe();
    api.purge('CUSTOMER', 'c1').subscribe();
    expect(http.expectOne('/api/admin/archive/CUSTOMER/c1/restore').request.method).toBe('POST');
    expect(http.expectOne('/api/admin/archive/CUSTOMER/c1').request.method).toBe('DELETE');
  });

  it('lists one type, with search and page', () => {
    api.list('SUPPLIER', 'atlas', 2).subscribe();
    const req = http.expectOne((r) => r.url === '/api/admin/archive');
    expect(req.request.params.get('type')).toBe('SUPPLIER');
    expect(req.request.params.get('q')).toBe('atlas');
    expect(req.request.params.get('page')).toBe('2');
  });

  it('has a tab for every type the backend archives', () => {
    expect(ARCHIVE_TYPES.map((t) => t.type).sort()).toEqual(
      ['CATEGORY', 'CUSTOMER', 'LOCATION', 'ORDER', 'PRODUCT', 'SUPPLIER', 'USER'].sort(),
    );
  });
});
