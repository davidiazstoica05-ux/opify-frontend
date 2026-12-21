import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { EstadisticasResponse } from '../models';
import { Estadisticas } from './estadisticas';

describe('Estadisticas', () => {
  let service: Estadisticas;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Estadisticas);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('mias pide /estadisticas/mias con el número de realizaciones', () => {
    service.mias(20).subscribe();

    const req = http.expectOne((r) => r.url === `${environment.apiUrl}/estadisticas/mias`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('ultimas')).toBe('20');
    req.flush({});
  });

  it('delPeriodo pide los últimos N días y la etiqueta si la hay', () => {
    service.delPeriodo(30, 4).subscribe();

    const req = http.expectOne((r) => r.url === `${environment.apiUrl}/estadisticas/mias`);
    expect(req.request.params.get('dias')).toBe('30');
    expect(req.request.params.get('etiquetaId')).toBe('4');
    req.flush({});
  });

  it('delPeriodo sin etiqueta no manda etiquetaId', () => {
    service.delPeriodo(7, null).subscribe();

    const req = http.expectOne((r) => r.url === `${environment.apiUrl}/estadisticas/mias`);
    expect(req.request.params.has('etiquetaId')).toBe(false);
    req.flush({});
  });

  it('mias devuelve lo que responde el back', () => {
    const respuesta: EstadisticasResponse = {
      totalRealizaciones: 2,
      realizacionesEnCurso: 0,
      realizacionesEsteMes: 2,
      notaMedia: 6.5,
      notaMediaAnterior: null,
      mejorNota: 8,
      mejorNotaTest: 'Test de Java',
      aciertosTotales: 5,
      fallosTotales: 2,
      enBlancoTotales: 1,
      tiempoMedioMinutos: 12.5,
      evolucion: [],
      porEtiqueta: [],
      testsAReforzar: [],
      testsPendientes: [],
    };
    let recibido: EstadisticasResponse | undefined;

    service.mias(10).subscribe((datos) => (recibido = datos));
    http.expectOne((r) => r.url === `${environment.apiUrl}/estadisticas/mias`).flush(respuesta);

    expect(recibido).toEqual(respuesta);
  });
});