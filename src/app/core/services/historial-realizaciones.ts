import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse, RealizacionResumenResponse } from '../models';

/** Filtros opcionales del listado de realizaciones del admin (A12). null = sin filtrar. */
export interface FiltrosRealizaciones {
  usuarioId: number | null;
  testId: number | null;
}

/**
 * Llamadas a la API del historial de realizaciones (HU-07: U6, U7, A12 y A13).
 * Está separado del servicio de "realizar un test" (HU-06) para no pisarnos al hacer merge.
 */
@Injectable({ providedIn: 'root' })
export class HistorialRealizaciones {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/realizaciones`;

  /** U6: una página de MIS realizaciones (USER). El back las manda de más reciente a más antigua. */
  listarMias(page: number): Observable<PageResponse<RealizacionResumenResponse>> {
    const params = new HttpParams().set('page', page);
    return this.http.get<PageResponse<RealizacionResumenResponse>>(`${this.url}/mias`, { params });
  }

  /** A12: una página de las realizaciones de TODOS (ADMIN), con filtros opcionales. */
  listarTodas(
    page: number,
    filtros: FiltrosRealizaciones,
  ): Observable<PageResponse<RealizacionResumenResponse>> {
    let params = new HttpParams().set('page', page);
    // Los filtros vacíos no se mandan: así el back no filtra por ellos
    if (filtros.usuarioId !== null) {
      params = params.set('usuarioId', filtros.usuarioId);
    }
    if (filtros.testId !== null) {
      params = params.set('testId', filtros.testId);
    }
    return this.http.get<PageResponse<RealizacionResumenResponse>>(
      `${environment.apiUrl}/admin/realizaciones`,
      { params },
    );
  }

  /** A15: una página (de las más grandes que admite el back) de las de un usuario. */
  listarDeUsuario(
    usuarioId: number,
    page: number,
  ): Observable<PageResponse<RealizacionResumenResponse>> {
    const params = new HttpParams().set('usuarioId', usuarioId).set('page', page).set('size', 50);
    return this.http.get<PageResponse<RealizacionResumenResponse>>(
      `${environment.apiUrl}/admin/realizaciones`,
      { params },
    );
  }

  /** U7 y A13. Da 204 sin cuerpo, 404 si no existe o 403 si es de otro usuario. */
  borrar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}