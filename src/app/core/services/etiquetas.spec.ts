import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { Etiquetas } from './etiquetas';

describe('Etiquetas', () => {
  let service: Etiquetas;
  let http: HttpTestingController;
  const url = `${environment.apiUrl}/etiquetas`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Etiquetas);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('crea con POST y edita con PUT al id', () => {
    const datos = { nombre: 'Java', color: 'AZUL' as const };
    service.crear(datos).subscribe();
    service.editar(3, datos).subscribe();

    const post = http.expectOne(url);
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual(datos);
    expect(http.expectOne(`${url}/3`).request.method).toBe('PUT');
  });

  it('borra con DELETE al id', () => {
    service.borrar(3).subscribe();
    expect(http.expectOne(`${url}/3`).request.method).toBe('DELETE');
  });
});
