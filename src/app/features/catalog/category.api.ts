import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from '../../core/http/api-url';
import { Category, CategoryRequest } from './catalog.models';

@Injectable({ providedIn: 'root' })
export class CategoryApi {
  private readonly http = inject(HttpClient);

  list(): Observable<Category[]> {
    return this.http.get<Category[]>(apiUrl('/api/admin/categories'));
  }

  create(request: CategoryRequest): Observable<Category> {
    return this.http.post<Category>(apiUrl('/api/admin/categories'), request);
  }

  update(id: string, request: CategoryRequest): Observable<Category> {
    return this.http.put<Category>(apiUrl(`/api/admin/categories/${id}`), request);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(apiUrl(`/api/admin/categories/${id}`));
  }
}
