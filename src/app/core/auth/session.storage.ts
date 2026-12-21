import { Injectable } from '@angular/core';
import { Session } from './auth.models';

const KEY = 'ely.admin.session';

/** Keeps the session across page reloads. Storage can be blocked (private mode): then it lives in memory only. */
@Injectable({ providedIn: 'root' })
export class SessionStorage {
  read(): Session | null {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) {
        return null;
      }
      const session = JSON.parse(raw) as Session;
      return session.token && session.expiresAt > Date.now() ? session : null;
    } catch {
      return null;
    }
  }

  write(session: Session): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(session));
    } catch {
      /* not persisted */
    }
  }

  clear(): void {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* nothing to clear */
    }
  }
}
