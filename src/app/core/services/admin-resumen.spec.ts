import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { AdminResumenResponse } from '../models';
import { AdminResumen } from './admin-resumen';

describe('AdminResumen', () => {
  let service: AdminResumen;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AdminResumen);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('obtener pide GET /admin/resumen y devuelve la respuesta tal cual', () => {
    const respuesta: AdminResumenResponse = {
      totalUsuarios: 3,
      usuariosNuevosMes: 1,
      totalTests: 5,
      testsPublicados: 4,
      totalPreguntas: 20,
      mediaOpciones: 3.75,
      totalRealizaciones: 12,
      realizacionesMes: 6,
      notaMediaMes: null,
      realizacionesPorDia: [{ fecha: '2026-12-18', total: 2 }],
      testsMasRealizados: [{ testId: 1, nombre: 'Constitución', total: 4 }],
      ultimosUsuarios: [],
    };
    let recibido: AdminResumenResponse | undefined;

    service.obtener().subscribe((r) => (recibido = r));

    const req = http.expectOne(`${environment.apiUrl}/admin/resumen`);
    expect(req.request.method).toBe('GET');
    req.flush(respuesta);
    expect(recibido).toEqual(respuesta);
  });
});
