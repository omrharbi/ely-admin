import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { computed } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { AuthService } from '../../core/auth/auth.service';
import { DashboardStore } from './dashboard.store';

function setup(admin: boolean) {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      DashboardStore,
      { provide: AuthService, useValue: { isAdmin: computed(() => admin) } },
    ],
  });
  const store = TestBed.inject(DashboardStore);
  store.init();
  return { store, http: TestBed.inject(HttpTestingController) };
}

describe('DashboardStore', () => {
  it('does not ask a seller for the sales figures', () => {
    const { http } = setup(false);
    expect(http.match((r) => r.url.endsWith('/stats/overview')).length).toBe(0);
    expect(http.match((r) => r.url.endsWith('/stock')).length).toBe(1);
  });

  it('keeps the page alive when one block fails', () => {
    const { store, http } = setup(true);
    http
      .expectOne((r) => r.url.endsWith('/stats/overview'))
      .flush({ code: 'X', message: 'Panne' }, { status: 500, statusText: 'Error' });
    http
      .expectOne((r) => r.url.endsWith('/stock'))
      .flush({ content: [], page: 0, size: 6, totalElements: 0, totalPages: 0 });
    expect(store.overview().error).toContain('serveur');
    expect(store.lowStock().data?.totalElements).toBe(0);
    expect(store.lowStock().error).toBeNull();
  });

  it('reloads the garage blocks with the chosen garage', () => {
    const { store, http } = setup(true);
    store.selectLocation('g1');
    const stock = http.match((r) => r.url.endsWith('/stock'));
    expect(stock.at(-1)?.request.params.get('locationId')).toBe('g1');
  });
});
