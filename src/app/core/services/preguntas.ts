import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse, PreguntaRequest, PreguntaResponse } from '../models';

/** Llamadas a la API del banco de preguntas (A6–A9). Solo ADMIN. */
@Injectable({ providedIn: 'root' })
export class Preguntas {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/preguntas`;

  /** A6: una página del banco. Si hay texto, filtra por el enunciado. */
  listar(page: number, texto: string): Observable<PageResponse<PreguntaResponse>> {
    let params = new HttpParams().set('page', page);
    // Si el buscador está vacío no mandamos ?texto=, así el back devuelve todas
    if (texto) {
      params = params.set('texto', texto);
    }
    return this.http.get<PageResponse<PreguntaResponse>>(this.url, { params });
  }

  /** A7 y A8 (editar): una pregunta con sus opciones. */
  obtener(id: number): Observable<PreguntaResponse> {
    return this.http.get<PreguntaResponse>(`${this.url}/${id}`);
  }

  /** A8 (crear). El back responde 201 con la pregunta ya guardada. */
  crear(pregunta: PreguntaRequest): Observable<PreguntaResponse> {
    return this.http.post<PreguntaResponse>(this.url, pregunta);
  }

  /** A8 (editar). Da 409 si la pregunta ya se ha contestado. */
  editar(id: number, pregunta: PreguntaRequest): Observable<PreguntaResponse> {
    return this.http.put<PreguntaResponse>(`${this.url}/${id}`, pregunta);
  }

  /** A9. Da 204 sin cuerpo, o 409 si está en un test o ya se ha contestado. */
  borrar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
