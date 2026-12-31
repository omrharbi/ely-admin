import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from '../../core/http/api-url';
import { Page } from '../../core/http/page';
import { ARCHIVE_PAGE_SIZE, ArchivedItem, ArchiveType } from './archive.models';

const RESOURCE: Record<ArchiveType, string> = {
  PRODUCT: 'products',
  CATEGORY: 'categories',
  SUPPLIER: 'suppliers',
  CUSTOMER: 'customers',
  USER: 'users',
  LOCATION: 'locations',
  ORDER: 'orders',
};

@Injectable({ providedIn: 'root' })
export class ArchiveApi {
  private readonly http = inject(HttpClient);

  /** "Supprimer" anywhere in the admin: the item goes to the archive. */
  archive(type: ArchiveType, id: string): Observable<void> {
    return this.http.delete<void>(apiUrl(`/api/admin/${RESOURCE[type]}/${id}`));
  }

  list(type: ArchiveType, q: string | undefined, page: number): Observable<Page<ArchivedItem>> {
    let params = new HttpParams()
      .set('type', type)
      .set('page', page)
      .set('size', ARCHIVE_PAGE_SIZE);
    if (q) params = params.set('q', q);
    return this.http.get<Page<ArchivedItem>>(apiUrl('/api/admin/archive'), { params });
  }

  counts(): Observable<Record<ArchiveType, number>> {
    return this.http.get<Record<ArchiveType, number>>(apiUrl('/api/admin/archive/counts'));
  }

  restore(type: ArchiveType, id: string): Observable<void> {
    return this.http.post<void>(apiUrl(`/api/admin/archive/${type}/${id}/restore`), null);
  }

  /** Erase for good. */
  purge(type: ArchiveType, id: string): Observable<void> {
    return this.http.delete<void>(apiUrl(`/api/admin/archive/${type}/${id}`));
  }
}
