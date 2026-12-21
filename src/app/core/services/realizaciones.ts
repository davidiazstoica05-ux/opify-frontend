import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  FinalizarRealizacionRequest,
  RealizacionDetalleResponse,
  RealizacionEnCursoResponse,
  TestEnCurso,
} from '../models';

/** Llamadas a la API para hacer un test (U4) y ver el resultado (U5). */
@Injectable({ providedIn: 'root' })
export class Realizaciones {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl;

  /** Test a medias. Al abrir la app se recupera el que hubiera en localStorage. */
  readonly enCurso = signal<TestEnCurso | null>(
    JSON.parse(localStorage.getItem('opify.enCurso') ?? 'null'),
  );

  /** Guarda el test a medias para que no se pierda al recargar. null = ya no hay ninguno. */
  guardarEnCurso(test: TestEnCurso | null): void {
    this.enCurso.set(test);
    localStorage.setItem('opify.enCurso', JSON.stringify(test));
  }

  /** U4: empieza el test. El back responde 201 con las preguntas, sin decir cuál es la correcta. */
  iniciar(testId: number): Observable<RealizacionEnCursoResponse> {
    return this.http.post<RealizacionEnCursoResponse>(`${this.url}/tests/${testId}/realizaciones`, null);
  }

  /** U4 -> U5: envía lo marcado y devuelve la corrección. 409 si ya estaba finalizada. */
  finalizar(id: number, request: FinalizarRealizacionRequest): Observable<RealizacionDetalleResponse> {
    return this.http.post<RealizacionDetalleResponse>(`${this.url}/realizaciones/${id}/finalizar`, request);
  }

  /** U5: la corrección de una realización. */
  obtener(id: number): Observable<RealizacionDetalleResponse> {
    return this.http.get<RealizacionDetalleResponse>(`${this.url}/realizaciones/${id}`);
  }
}
