import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  EtiquetaResponse,
  PageParams,
  PageResponse,
  Tamano,
  TestDetalleResponse,
  TestRequest,
  TestResumenResponse,
} from '../models';

/** Filtros del catálogo (U2) y del listado del admin (A2). Los que no vengan no se envían. */
export interface TestFiltros extends PageParams {
  q?: string;
  /** Id de la etiqueta. */
  etiqueta?: number | null;
  /** Solo para el ADMIN (A2): true = publicados, false = borradores, null = todos. */
  publicado?: boolean | null;
  /** CORTO, MEDIO o LARGO. null = todos los tamaños. */
  tamano?: Tamano | null;
}

/** Llamadas a la API de tests: catálogo (U2, A2), ficha (U3, A3) y gestión del admin (A4, A5). */
@Injectable({ providedIn: 'root' })
export class Tests {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/tests`;

  /** GET /tests?q=&etiqueta=&publicado=&tamano=&page=&size=&sort= */
  findAll(filtros: TestFiltros = {}): Observable<PageResponse<TestResumenResponse>> {
    let params = new HttpParams();
    for (const [clave, valor] of Object.entries(filtros)) {
      if (valor !== undefined && valor !== null && valor !== '') {
        params = params.set(clave, String(valor));
      }
    }
    return this.http.get<PageResponse<TestResumenResponse>>(this.url, { params });
  }

  /** GET /tests/{id} */
  findById(id: number): Observable<TestDetalleResponse> {
    return this.http.get<TestDetalleResponse>(`${this.url}/${id}`);
  }

  /** A4 (crear). El back responde 201 con la ficha del test ya guardado. */
  crear(test: TestRequest): Observable<TestDetalleResponse> {
    return this.http.post<TestDetalleResponse>(this.url, test);
  }

  /** A4 (editar). 409 si ya se ha hecho y se cambian preguntas, puntuaciones, penalización o tiempo. */
  actualizar(id: number, test: TestRequest): Observable<TestDetalleResponse> {
    return this.http.put<TestDetalleResponse>(`${this.url}/${id}`, test);
  }

  /** A5. 204 sin cuerpo, o 409 si alguien ya lo ha hecho (entonces hay que despublicarlo). */
  borrar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  /**
   * GET /etiquetas, para el filtro del catálogo.
   * Va aquí para no crear el service de etiquetas, que es de la HU-12.
   */
  etiquetas(): Observable<EtiquetaResponse[]> {
    return this.http.get<EtiquetaResponse[]>(`${environment.apiUrl}/etiquetas`);
  }
}
