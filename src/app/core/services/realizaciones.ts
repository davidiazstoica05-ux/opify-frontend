import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth-service';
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
  private readonly auth = inject(AuthService);
  private readonly url = environment.apiUrl;

  /** Test a medias. Al abrir la app se recupera el que hubiera en localStorage. */
  private readonly guardado = signal<TestEnCurso | null>(
    JSON.parse(localStorage.getItem('opify.enCurso') ?? 'null'),
  );

  /** El test a medias, solo si es del usuario conectado: ni el ADMIN ni otro USER lo ven. */
  readonly enCurso = computed(() => {
    const test = this.guardado();
    return test?.usuarioId === this.auth.usuario()?.id ? test : null;
  });

  /** Guarda el test a medias para que no se pierda al recargar. null = ya no hay ninguno. */
  guardarEnCurso(test: TestEnCurso | null): void {
    this.guardado.set(test);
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
