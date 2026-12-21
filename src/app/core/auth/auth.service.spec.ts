import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { authInterceptor } from '../http/auth.interceptor';
import { AuthService } from './auth.service';

const loginResponse = (role: 'ADMIN' | 'SELLER') => ({
  accessToken: 'jwt-token',
  tokenType: 'Bearer',
  expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
  user: { id: 'u1', email: 'a@ely.ma', fullName: 'Omar R', role, active: true, createdAt: '' },
});

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  function login(role: 'ADMIN' | 'SELLER' = 'ADMIN') {
    auth.login(' a@ely.ma ', 'pw').subscribe();
    const req = http.expectOne('/api/admin/auth/login');
    expect(req.request.body).toEqual({ email: 'a@ely.ma', password: 'pw' });
    req.flush(loginResponse(role));
  }

  it('keeps the session and the role after login', () => {
    login('SELLER');
    expect(auth.isLoggedIn()).toBe(true);
    expect(auth.isAdmin()).toBe(false);
    expect(auth.user()?.fullName).toBe('Omar R');
    expect(localStorage.getItem('ely.admin.session')).toContain('jwt-token');
  });

  it('sends the token to the backend and logs out on 401', () => {
    login();
    TestBed.inject(HttpClient)
      .get('/api/admin/orders')
      .subscribe({ error: () => undefined });
    const req = http.expectOne('/api/admin/orders');
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-token');
    req.flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isLoggedIn()).toBe(false);
    expect(localStorage.getItem('ely.admin.session')).toBeNull();
  });

  it('does not send the token to other sites', () => {
    login();
    TestBed.inject(HttpClient).get('https://example.com/x').subscribe();
    expect(http.expectOne('https://example.com/x').request.headers.has('Authorization')).toBe(
      false,
    );
  });
});
