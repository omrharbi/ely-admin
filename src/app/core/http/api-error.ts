import { HttpErrorResponse } from '@angular/common/http';

/** Body of every backend error: { code, message, details }. */
export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, string>;
}

const MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: 'E-mail ou mot de passe incorrect.',
  FORBIDDEN: "Vous n'avez pas accès à cette action.",
  ACCESS_DENIED: "Vous n'avez pas accès à cette action.",
  VALIDATION_ERROR: 'Certains champs ne sont pas valides.',
  NOT_FOUND: 'Élément introuvable.',
};

/** French message to show for any failed call. */
/** extra: codes of the calling feature (catalog, orders…) on top of the common ones. */
export function errorMessage(err: unknown, extra: Record<string, string> = {}): string {
  if (!(err instanceof HttpErrorResponse)) {
    return 'Une erreur inattendue est survenue. Réessayez.';
  }
  if (err.status === 0) {
    return 'Serveur injoignable. Vérifiez votre connexion puis réessayez.';
  }
  const body = err.error as Partial<ApiError> | null;
  if (err.status === 429) {
    const seconds = Number(err.headers.get('Retry-After'));
    const minutes = Math.max(1, Math.ceil((Number.isFinite(seconds) ? seconds : 60) / 60));
    return `Trop de tentatives. Réessayez dans ${minutes} min.`;
  }
  const known = body?.code ? (extra[body.code] ?? MESSAGES[body.code]) : undefined;
  if (known) {
    return known;
  }
  if (err.status >= 500) {
    return 'Le serveur a rencontré un problème. Réessayez dans un instant.';
  }
  return body?.message ?? 'La demande a échoué. Réessayez.';
}
