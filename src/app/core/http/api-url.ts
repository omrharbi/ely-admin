import { environment } from '../../../environments/environment';

/** apiUrl('/api/admin/orders') → full address of the backend endpoint. */
export function apiUrl(path: string): string {
  return environment.apiUrl.replace(/\/$/, '') + path;
}

export function isApiRequest(url: string): boolean {
  return url.startsWith(apiUrl('/api/'));
}
