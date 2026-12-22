import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from '../../core/http/api-url';
import { Page } from '../../core/http/page';
import { Photo, Product, ProductFilter, ProductRequest } from './catalog.models';

export const PRODUCT_PAGE_SIZE = 20;

@Injectable({ providedIn: 'root' })
export class ProductApi {
  private readonly http = inject(HttpClient);

  list(filter: ProductFilter): Observable<Page<Product>> {
    let params = new HttpParams().set('size', PRODUCT_PAGE_SIZE).set('page', filter.page ?? 0);
    if (filter.q) params = params.set('q', filter.q);
    if (filter.type) params = params.set('type', filter.type);
    if (filter.categoryId) params = params.set('categoryId', filter.categoryId);
    if (filter.active != null) params = params.set('active', filter.active);
    return this.http.get<Page<Product>>(apiUrl('/api/admin/products'), { params });
  }

  get(id: string): Observable<Product> {
    return this.http.get<Product>(apiUrl(`/api/admin/products/${id}`));
  }

  /** New product with its first photos in one multipart request. */
  create(request: ProductRequest, files: File[]): Observable<Product> {
    if (files.length === 0) {
      return this.http.post<Product>(apiUrl('/api/admin/products'), request);
    }
    const form = toFormData(request);
    files.forEach((f) => form.append('files', f, f.name));
    return this.http.post<Product>(apiUrl('/api/admin/products'), form);
  }

  update(id: string, request: ProductRequest): Observable<Product> {
    return this.http.put<Product>(apiUrl(`/api/admin/products/${id}`), request);
  }

  addPhoto(id: string, file: File): Observable<Photo> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.http.post<Photo>(apiUrl(`/api/admin/products/${id}/photos`), form);
  }

  deletePhoto(id: string, photoId: string): Observable<void> {
    return this.http.delete<void>(apiUrl(`/api/admin/products/${id}/photos/${photoId}`));
  }

  reorderPhotos(id: string, photoIds: string[]): Observable<Photo[]> {
    return this.http.put<Photo[]>(apiUrl(`/api/admin/products/${id}/photos/order`), { photoIds });
  }
}

/** Spring binds nested fields of a multipart form as "tireSpec.widthMm". Empty values are left out. */
export function toFormData(request: ProductRequest): FormData {
  const form = new FormData();
  const add = (key: string, value: unknown) => {
    if (value !== null && value !== undefined && value !== '') {
      form.append(key, String(value));
    }
  };
  for (const [key, value] of Object.entries(request)) {
    if (key === 'tireSpec' && value) {
      for (const [k, v] of Object.entries(value as object)) {
        add(`tireSpec.${k}`, v);
      }
    } else if (key !== 'tireSpec') {
      add(key, value);
    }
  }
  return form;
}
