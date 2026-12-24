import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Role } from '../../core/auth/auth.models';
import { apiUrl } from '../../core/http/api-url';

export interface AppUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  active: boolean;
  createdAt: string;
}

export const USER_ERRORS: Record<string, string> = {
  EMAIL_TAKEN: 'Cet e-mail est déjà utilisé par un autre compte.',
  CANNOT_CHANGE_SELF: 'Vous ne pouvez pas désactiver votre propre compte ni changer votre rôle.',
};

@Injectable({ providedIn: 'root' })
export class UsersApi {
  private readonly http = inject(HttpClient);

  list(): Observable<AppUser[]> {
    return this.http.get<AppUser[]>(apiUrl('/api/admin/users'));
  }

  create(body: {
    email: string;
    fullName: string;
    password: string;
    role: Role;
  }): Observable<AppUser> {
    return this.http.post<AppUser>(apiUrl('/api/admin/add-user'), body);
  }

  /** password: null keeps the current one. */
  update(
    id: string,
    body: { fullName: string; role: Role; active: boolean; password: string | null },
  ): Observable<AppUser> {
    return this.http.put<AppUser>(apiUrl(`/api/admin/users/${id}`), body);
  }
}
