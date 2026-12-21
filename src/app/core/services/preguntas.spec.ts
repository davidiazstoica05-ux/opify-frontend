import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { Preguntas } from './preguntas';

describe('Preguntas', () => {
  let service: Preguntas;
  let http: HttpTestingController;
  const url = `${environment.apiUrl}/preguntas`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Preguntas);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('busca mandando todos los filtros, la página y el orden', () => {
    service
      .buscar(
        {
          texto: '  plazo ',
          tema: 'TEMA_2',
          etiquetas: [1, 4],
          tipo: 'UNICA',
          estado: 'USADA',
          minUsos: 2,
          desde: '2026-01-01',
          hasta: '2026-12-31',
        },
        { page: 1, size: 20, sort: 'tema,asc' },
      )
      .subscribe();

    const { params } = http.expectOne((r) => r.url === url).request;
    expect(Object.fromEntries(params.keys().map((k) => [k, params.get(k)]))).toEqual({
      texto: 'plazo',
      tema: 'TEMA_2',
      etiquetas: '1,4',
      tipo: 'UNICA',
      estado: 'USADA',
      minUsos: '2',
      desde: '2026-01-01',
      hasta: '2026-12-31',
      page: '1',
      size: '20',
      sort: 'tema,asc',
    });
  });

  it('no manda los filtros vacíos', () => {
    service
      .buscar({ texto: '  ', tema: '', etiquetas: [], tipo: '', estado: '', minUsos: 0 })
      .subscribe();

    expect(http.expectOne(url).request.params.keys()).toEqual([]);
  });

  it('listar filtra por texto y página (selector del formulario de test)', () => {
    service.listar(2, 'ley').subscribe();

    expect(http.expectOne(`${url}?texto=ley&page=2`).request.method).toBe('GET');
  });
});
