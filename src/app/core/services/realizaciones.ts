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

  /** El servicio no se destruye al cambiar de pantalla: aquí sobrevive el test a medias. */
  readonly enCurso = signal<TestEnCurso | null>(null);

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
