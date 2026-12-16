import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageParams, PageResponse, TestDetalleResponse, TestResumenResponse } from '../models';

/** Filtros del catálogo (U2). Los que no vengan no se envían. */
export interface TestFiltros extends PageParams {
  q?: string;
  /** Id de la etiqueta. */
  etiqueta?: number | null;
}

@Injectable({ providedIn: 'root' })
export class TestService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/tests`;

  /** GET /tests?q=&etiqueta=&page=&size=&sort= */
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
}
