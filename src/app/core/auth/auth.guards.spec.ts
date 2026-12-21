import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { computed, signal } from '@angular/core';
import { describe, expect, it } from 'vitest';
import { adminGuard, authGuard, guestGuard } from './auth.guards';
import { AuthService } from './auth.service';

function setup(state: 'out' | 'seller' | 'admin') {
  const role = signal(state);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      {
        provide: AuthService,
        useValue: {
          isLoggedIn: computed(() => role() !== 'out'),
          isAdmin: computed(() => role() === 'admin'),
        },
      },
    ],
  });
  return TestBed.inject(Router);
}

const run = (guard: typeof authGuard, url = '/orders') =>
  TestBed.runInInjectionContext(() => guard({} as never, { url } as never));

describe('guards', () => {
  it('sends a logged-out user to login with the page to come back to', () => {
    const router = setup('out');
    const result = run(authGuard) as UrlTree;
    expect(router.serializeUrl(result)).toBe('/login?returnUrl=%2Forders');
  });

  it('keeps a seller out of admin pages', () => {
    const router = setup('seller');
    expect(run(authGuard)).toBe(true);
    expect(router.serializeUrl(run(adminGuard) as UrlTree)).toBe('/');
  });

  it('lets an admin in and sends a logged-in user away from login', () => {
    const router = setup('admin');
    expect(run(adminGuard)).toBe(true);
    expect(router.serializeUrl(run(guestGuard) as UrlTree)).toBe('/');
  });
});
