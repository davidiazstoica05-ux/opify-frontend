import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FavoritoResponse, PageResponse } from '../models';

/** Llamadas a la API de favoritos del usuario actual (U2, U3 y U11). */
@Injectable({ providedIn: 'root' })
export class Favoritos {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/favoritos`;

  /** U11: una página de mis favoritos, el último añadido primero. */
  listar(page: number): Observable<PageResponse<FavoritoResponse>> {
    const params = new HttpParams().set('page', page);
    return this.http.get<PageResponse<FavoritoResponse>>(this.url, { params });
  }

  /** Marca un test como favorito. Idempotente: si ya lo era, no pasa nada. */
  marcar(testId: number): Observable<void> {
    return this.http.put<void>(`${this.url}/${testId}`, null);
  }

  /** Quita un test de favoritos. Idempotente: si no lo era, no pasa nada. */
  quitar(testId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${testId}`);
  }
}
