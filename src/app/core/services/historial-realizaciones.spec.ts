import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { HistorialRealizaciones } from './historial-realizaciones';

describe('HistorialRealizaciones', () => {
  let service: HistorialRealizaciones;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(HistorialRealizaciones);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('listarMias pide /realizaciones/mias con la página', () => {
    service.listarMias(2).subscribe();

    const req = http.expectOne((r) => r.url === `${environment.apiUrl}/realizaciones/mias`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('page')).toBe('2');
    req.flush({});
  });

  it('listarTodas solo manda los filtros que tienen valor', () => {
    service.listarTodas(0, { usuarioId: 3, testId: null }).subscribe();

    const req = http.expectOne((r) => r.url === `${environment.apiUrl}/admin/realizaciones`);
    expect(req.request.params.get('usuarioId')).toBe('3');
    expect(req.request.params.has('testId')).toBe(false);
    req.flush({});
  });

  it('borrar hace DELETE a /realizaciones/{id}', () => {
    service.borrar(7).subscribe();

    const req = http.expectOne(`${environment.apiUrl}/realizaciones/7`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });
});