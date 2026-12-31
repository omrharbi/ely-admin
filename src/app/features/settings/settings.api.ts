import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from '../../core/http/api-url';

export interface ShopSettings {
  companyName: string;
  logoUrl: string | null;
  address: string | null;
  city: string | null;
  phone: string | null;
  email: string | null;
  iceNumber: string | null;
  rcNumber: string | null;
  taxIdNumber: string | null;
  patenteNumber: string | null;
  vatEnabled: boolean;
  bankName: string | null;
  bankRib: string | null;
  whatsappNumber: string | null;
  orderAlertEmail: string | null;
  deliveryFeeCents: number;
  freeDeliveryFromCents: number | null;
  codEnabled: boolean;
  transferEnabled: boolean;
  whatsappEnabled: boolean;
  openingHours: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  updatedAt: string | null;
}

export type SettingsRequest = Omit<ShopSettings, 'logoUrl' | 'updatedAt'>;

export const SETTINGS_ERRORS: Record<string, string> = {
  INVALID_RIB: 'Un RIB marocain comporte 24 chiffres.',
  NO_PAYMENT_METHOD: 'Activez au moins un mode de paiement pour le site.',
  RIB_REQUIRED: 'Le paiement par virement nécessite le RIB de la boutique.',
  WHATSAPP_REQUIRED: 'Les commandes WhatsApp nécessitent le numéro WhatsApp de la boutique.',
  INVALID_PHONE: 'Numéro marocain attendu (05, 06 ou 07).',
  FILE_TOO_LARGE: 'Le logo dépasse la taille autorisée.',
  UNSUPPORTED_IMAGE_TYPE: 'Logo : JPEG, PNG ou WebP.',
  IMAGE_UPLOAD_FAILED: "L'envoi du logo a échoué (Cloudinary). Réessayez.",
  IMAGE_STORAGE_NOT_CONFIGURED: "Le stockage des images n'est pas configuré (Cloudinary).",
};

/** File name of a downloaded backup: ely-sauvegarde-2026-12-31-1641.sql.gz */
export function backupFileName(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `ely-sauvegarde-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}.sql.gz`;
}

@Injectable({ providedIn: 'root' })
export class SettingsApi {
  private readonly http = inject(HttpClient);

  get(): Observable<ShopSettings> {
    return this.http.get<ShopSettings>(apiUrl('/api/admin/settings'));
  }

  update(body: SettingsRequest): Observable<ShopSettings> {
    return this.http.put<ShopSettings>(apiUrl('/api/admin/settings'), body);
  }

  uploadLogo(file: File): Observable<ShopSettings> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.http.post<ShopSettings>(apiUrl('/api/admin/settings/logo'), form);
  }

  deleteLogo(): Observable<ShopSettings> {
    return this.http.delete<ShopSettings>(apiUrl('/api/admin/settings/logo'));
  }

  /** Full copy of the database (ADMIN), as a gzipped SQL file. */
  backup(): Observable<Blob> {
    return this.http.get(apiUrl('/api/admin/backup'), { responseType: 'blob' });
  }
}
