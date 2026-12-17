import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { EstadisticasResponse } from '../models';

/** Los únicos valores que admite el back en ?ultimas= (el filtro de U1 y U8). */
export const OPCIONES_ULTIMAS = [10, 20, 50] as const;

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
}