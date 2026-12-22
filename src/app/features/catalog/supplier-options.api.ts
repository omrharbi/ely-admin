import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { apiUrl } from '../../core/http/api-url';
import { Page } from '../../core/http/page';
import { Ref } from './catalog.models';

/** Active suppliers for the product form's select (ADMIN only). */
@Injectable({ providedIn: 'root' })
export class SupplierOptionsApi {
  private readonly http = inject(HttpClient);

  list(): Observable<Ref[]> {
    return this.http
      .get<Page<Ref>>(apiUrl('/api/admin/suppliers'), { params: { active: true, size: 200 } })
      .pipe(map((p) => p.content.map(({ id, name }) => ({ id, name }))));
  }
}
