import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  PageParams,
  PageResponse,
  PreguntaFiltro,
  PreguntaRequest,
  PreguntaResponse,
} from '../models';

/** Llamadas a la API del banco de preguntas (A6–A9). Solo ADMIN. */
@Injectable({ providedIn: 'root' })
export class Preguntas {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/preguntas`;

  /** A6: búsqueda avanzada. Solo se mandan los filtros que tienen valor. */
  buscar(
    filtro: PreguntaFiltro,
    pagina: PageParams = {},
  ): Observable<PageResponse<PreguntaResponse>> {
    const valores: Record<string, string | number | undefined> = {
      texto: filtro.texto?.trim(),
      tema: filtro.tema,
      etiquetas: filtro.etiquetas?.join(','),
      tipo: filtro.tipo,
      estado: filtro.estado,
      minUsos: filtro.minUsos || undefined, // 0 es "sin mínimo"
      desde: filtro.desde,
      hasta: filtro.hasta,
      page: pagina.page,
      size: pagina.size,
      sort: pagina.sort,
    };
    let params = new HttpParams();
    for (const [nombre, valor] of Object.entries(valores)) {
      if (valor !== undefined && valor !== '') {
        params = params.set(nombre, valor);
      }
    }
    return this.http.get<PageResponse<PreguntaResponse>>(this.url, { params });
  }

  /** Selector de preguntas del formulario de test (A4): solo filtra por texto. */
  listar(page: number, texto: string): Observable<PageResponse<PreguntaResponse>> {
    return this.buscar({ texto }, { page });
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
