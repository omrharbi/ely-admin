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
  // Archive (delete / restore / erase for good)
  PRODUCT_RESERVED: 'Des commandes en cours réservent encore cet article.',
  CUSTOMER_HAS_OPEN_ORDERS: 'Ce client a des commandes en cours.',
  CUSTOMER_HAS_CREDIT: 'Ce client doit encore de l’argent : encaissez ou annulez d’abord.',
  CUSTOMER_ARCHIVED: 'Un client avec ce téléphone est dans l’Archive : restaurez-le.',
  CANNOT_ARCHIVE_SELF: 'Vous ne pouvez pas supprimer votre propre compte.',
  LAST_ADMIN: 'C’est le dernier administrateur actif.',
  LOCATION_IS_DEFAULT: 'Choisissez d’abord un autre garage par défaut.',
  LOCATION_NOT_EMPTY: 'Il reste du stock dans ce garage : transférez-le d’abord.',
  LOCATION_HAS_OPEN_ORDERS: 'Des commandes en cours utilisent ce garage.',
  ORDER_NOT_CLOSED: 'Annulez ou retournez la vente avant de la supprimer.',
  ORDER_NOT_DELIVERED: 'Seule une vente livrée a des paiements modifiables.',
  RESTORE_CONFLICT: 'Un élément actif porte déjà ce nom, téléphone, e-mail ou cette référence.',
  PURGE_HAS_SALES:
    'Cet article apparaît dans des ventes : il reste dans l’Archive pour garder les factures justes.',
  CUSTOMER_HAS_SALES:
    'Ce client a des ventes livrées ou en cours : il reste dans l’Archive pour garder les factures et le chiffre d’affaires justes.',
  PURGE_HAS_ORDERS:
    'Des ventes y sont liées : il reste dans l’Archive pour garder les factures justes.',
  PURGE_IN_USE: 'Encore utilisé ailleurs : suppression définitive impossible.',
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
