import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AdminResumenResponse } from '../models';

/** Llamada a la API del panel de administración (HU-13: A1). */
@Injectable({ providedIn: 'root' })
export class AdminResumen {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/admin/resumen`;

  /** A1: todos los datos del panel en una sola petición. Solo ADMIN (403 si es USER). */
  obtener(): Observable<AdminResumenResponse> {
    return this.http.get<AdminResumenResponse>(this.url);
  }
}
