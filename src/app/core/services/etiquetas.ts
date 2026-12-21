import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { EtiquetaRequest, EtiquetaResponse } from '../models';

/** Llamadas a la API de etiquetas: listar (cualquier autenticado) y A10–A11 (ADMIN). */
@Injectable({ providedIn: 'root' })
export class Etiquetas {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/etiquetas`;

  /** Todas, sin paginar: son pocas. También la usa el filtro del catálogo (U2). */
  listar(): Observable<EtiquetaResponse[]> {
    return this.http.get<EtiquetaResponse[]>(this.url);
  }

  /** 201, o 409 si el nombre ya existe. */
  crear(etiqueta: EtiquetaRequest): Observable<EtiquetaResponse> {
    return this.http.post<EtiquetaResponse>(this.url, etiqueta);
  }

  /** 409 si otra etiqueta ya tiene ese nombre. */
  editar(id: number, etiqueta: EtiquetaRequest): Observable<EtiquetaResponse> {
    return this.http.put<EtiquetaResponse>(`${this.url}/${id}`, etiqueta);
  }

  /** 204, o 409 si está en algún test. */
  borrar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
