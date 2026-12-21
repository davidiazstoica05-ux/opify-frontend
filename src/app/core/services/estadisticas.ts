import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { EstadisticasResponse } from '../models';

/** Los únicos valores que admite el back en ?ultimas= (el filtro de U1 y U8). */
export const OPCIONES_ULTIMAS = [10, 20, 50] as const;

/** Los únicos valores que admite el back en ?dias= (el desplegable «Periodo» de U8). */
export const OPCIONES_DIAS = [7, 30, 90, 365] as const;

/** Llamadas a la API de estadísticas (HU-08: U1 y U8). */
@Injectable({ providedIn: 'root' })
export class Estadisticas {
  private readonly http = inject(HttpClient);

  /** Estadísticas del usuario actual, calculadas con sus últimas N realizaciones finalizadas. */
  mias(ultimas: number): Observable<EstadisticasResponse> {
    const params = new HttpParams().set('ultimas', ultimas);
    return this.http.get<EstadisticasResponse>(`${environment.apiUrl}/estadisticas/mias`, {
      params,
    });
  }

  /** Estadísticas de los últimos N días; con etiquetaId, solo de los tests con esa etiqueta (U8). */
  delPeriodo(dias: number, etiquetaId: number | null): Observable<EstadisticasResponse> {
    let params = new HttpParams().set('dias', dias);
    if (etiquetaId !== null) {
      params = params.set('etiquetaId', etiquetaId);
    }
    return this.http.get<EstadisticasResponse>(`${environment.apiUrl}/estadisticas/mias`, {
      params,
    });
  }
}
