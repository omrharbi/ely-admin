import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { map, Observable } from 'rxjs';
import { apiUrl } from '../http/api-url';
import { LoginResponse, Session, SessionUser } from './auth.models';
import { SessionStorage } from './session.storage';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly storage = inject(SessionStorage);

  private readonly session = signal<Session | null>(this.storage.read());
  private expiryTimer?: ReturnType<typeof setTimeout>;

  readonly user = computed<SessionUser | null>(() => this.session()?.user ?? null);
  readonly isLoggedIn = computed(() => this.session() !== null);
  readonly isAdmin = computed(() => this.user()?.role === 'ADMIN');

  constructor() {
    this.scheduleExpiry();
  }

  token(): string | null {
    const s = this.session();
    return s && s.expiresAt > Date.now() ? s.token : null;
  }

  login(email: string, password: string): Observable<SessionUser> {
    return this.http
      .post<LoginResponse>(apiUrl('/api/admin/auth/login'), { email: email.trim(), password })
      .pipe(
        map((res) => {
          const { id, email: mail, fullName, role } = res.user;
          const session: Session = {
            token: res.accessToken,
            expiresAt: Date.parse(res.expiresAt),
            user: { id, email: mail, fullName, role },
          };
          this.session.set(session);
          this.storage.write(session);
          this.scheduleExpiry();
          return session.user;
        }),
      );
  }

  /** expired: the token ran out (or the server refused it) — the login page says so. */
  logout(expired = false): void {
    clearTimeout(this.expiryTimer);
    this.session.set(null);
    this.storage.clear();
    const returnUrl = expired ? this.router.url : undefined;
    this.router.navigate(['/login'], {
      queryParams: expired ? { expired: 1, returnUrl } : {},
    });
  }

  private scheduleExpiry(): void {
    clearTimeout(this.expiryTimer);
    const s = this.session();
    if (s) {
      // setTimeout tops out at ~24.8 days; a token lasts hours.
      this.expiryTimer = setTimeout(() => this.logout(true), Math.max(0, s.expiresAt - Date.now()));
    }
  }
}
