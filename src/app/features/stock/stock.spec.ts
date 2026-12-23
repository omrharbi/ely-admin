import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { StockApi } from './stock.api';
import { signed } from './stock.labels';

describe('signed', () => {
  it('shows the direction of a movement', () => {
    expect(signed(5)).toBe('+5');
    expect(signed(-3)).toBe('−3');
    expect(signed(0)).toBe('0');
  });
});

describe('StockApi', () => {
  let api: StockApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(StockApi);
    http = TestBed.inject(HttpTestingController);
  });

  it('sends only the journal filters that are set', () => {
    api.journal({ type: 'ENTRY', from: '2026-12-01', page: 2 }).subscribe();
    const req = http.expectOne((r) => r.url === '/api/admin/stock/movements');
    expect(req.request.params.get('type')).toBe('ENTRY');
    expect(req.request.params.get('from')).toBe('2026-12-01');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.has('locationId')).toBe(false);
  });

  it('asks for the low-stock lines of one garage', () => {
    api.list({ lowOnly: true, locationId: 'g1' }).subscribe();
    const req = http.expectOne((r) => r.url === '/api/admin/stock');
    expect(req.request.params.get('lowOnly')).toBe('true');
    expect(req.request.params.get('locationId')).toBe('g1');
  });

  it('posts a count with the counted quantity, not a difference', () => {
    api.adjust('p1', { countedQuantity: 20, note: 'Inventaire', locationId: 'g1' }).subscribe();
    const req = http.expectOne('/api/admin/stock/p1/adjustments');
    expect(req.request.body).toEqual({ countedQuantity: 20, note: 'Inventaire', locationId: 'g1' });
  });
});
