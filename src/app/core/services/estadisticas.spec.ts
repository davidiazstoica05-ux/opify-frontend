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

  it('mias devuelve lo que responde el back', () => {
    const respuesta: EstadisticasResponse = {
      totalRealizaciones: 2,
      notaMedia: 6.5,
      mejorNota: 8,
      aciertosTotales: 5,
      fallosTotales: 2,
      enBlancoTotales: 1,
      evolucion: [],
      porEtiqueta: [],
    };
    let recibido: EstadisticasResponse | undefined;

    service.mias(10).subscribe((datos) => (recibido = datos));
    http.expectOne((r) => r.url === `${environment.apiUrl}/estadisticas/mias`).flush(respuesta);

    expect(recibido).toEqual(respuesta);
  });
});