import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { PageResponse, PreguntaResponse } from '../../../core/models';
import { Etiquetas } from '../../../core/services/etiquetas';
import { Preguntas } from '../../../core/services/preguntas';
import { Temas } from '../../../core/services/temas';
import { BancoPreguntas } from './banco-preguntas';

const pregunta: PreguntaResponse = {
  id: 1,
  enunciado: '¿Cuál es el plazo máximo?',
  explicacion: null,
  tema: { codigo: 'TEMA_5', numero: 5, nombre: 'Ley 39/2015' },
  etiquetas: [{ id: 1, nombre: 'Procedimiento', color: 'VERDE' }],
  tipo: 'UNICA',
  multiple: false,
  vecesUsada: 2,
  fechaActualizacion: '2026-12-02T10:00:00',
  opciones: [],
};

describe('BancoPreguntas', () => {
  let contenido: PreguntaResponse[];
  const buscar = vi.fn();

  beforeEach(() => {
    contenido = [pregunta];
    buscar.mockReset();
    buscar.mockImplementation((_filtro, { page = 0, size = 10 }) => {
      const respuesta: PageResponse<PreguntaResponse> = {
        content: contenido,
        page,
        size,
        totalElements: contenido.length ? 30 : 0,
        totalPages: contenido.length ? 3 : 0,
        first: page === 0,
        last: page === 2,
      };
      return of(respuesta);
    });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'banco', component: BancoPreguntas }]),
        { provide: Preguntas, useValue: { buscar } },
        { provide: Temas, useValue: { listar: () => of([pregunta.tema]) } },
        { provide: Etiquetas, useValue: { listar: () => of(pregunta.etiquetas) } },
      ],
    });
  });

  afterEach(() => vi.useRealTimers());

  async function abrir(url = '/banco') {
    const harness = await RouterTestingHarness.create();
    const pantalla = await harness.navigateByUrl(url, BancoPreguntas);
    const html = harness.routeNativeElement as HTMLElement;
    const estable = () => harness.fixture.whenStable();
    await estable();
    return { pantalla, html, estable, url: () => TestBed.inject(Router).url };
  }

  /** La última llamada del listado (no la del total del banco, que pide size 1). */
  const ultimaBusqueda = () => buscar.mock.calls.filter(([, p]) => p.size !== 1).at(-1)!;

  it('lee la URL, pide eso a la API y pinta chips y término resaltado', async () => {
    const { html } = await abrir(
      '/banco?texto=plazo&etiquetas=1&estado=USADA&sort=tema,asc&page=1',
    );

    const [filtro, paginacion] = ultimaBusqueda();
    expect(filtro).toMatchObject({ texto: 'plazo', etiquetas: [1], estado: 'USADA' });
    expect(paginacion).toEqual({ page: 1, size: 10, sort: 'tema,asc' });
    const chips = [...html.querySelectorAll('.chip')].map((c) => c.textContent!.trim());
    expect(chips).toEqual(['Texto: “plazo”', 'Etiqueta: Procedimiento', 'Usadas en algún test']);
    expect(html.querySelector('.banco__marca')!.textContent).toBe('plazo');
    expect(html.querySelector('tbody')!.textContent).toContain('¿Cuál es el plazo máximo?');
  });

  it('al cambiar un filtro vuelve a la primera página', async () => {
    const { pantalla, estable, url } = await abrir('/banco?page=2');

    pantalla.form.controls.tema.setValue('TEMA_5');
    await estable();

    expect(url()).toBe('/banco?tema=TEMA_5');
  });

  it('el texto espera 300 ms antes de buscar', async () => {
    const { pantalla, url } = await abrir();
    vi.useFakeTimers();

    pantalla.form.controls.texto.setValue('plazo');
    await vi.advanceTimersByTimeAsync(299);
    expect(url()).toBe('/banco');

    await vi.advanceTimersByTimeAsync(1);
    expect(url()).toBe('/banco?texto=plazo');
  });

  it('con las fechas al revés no busca', async () => {
    const { pantalla, estable, url } = await abrir('/banco?desde=2026-12-10');

    pantalla.form.controls.hasta.setValue('2026-12-01');
    await estable();

    expect(url()).toBe('/banco?desde=2026-12-10');
    expect(pantalla.form.hasError('rango')).toBe(true);
  });

  it('la cabecera activa cambia la dirección', async () => {
    const { html, estable, url } = await abrir();

    html.querySelector<HTMLButtonElement>('.banco__activa button')!.click();
    await estable();

    expect(url()).toBe('/banco?sort=fechaActualizacion,asc');
  });

  it('«Limpiar filtros» vacía formulario y URL', async () => {
    const { pantalla, html, estable, url } = await abrir('/banco?tipo=UNICA&minUsos=2');

    html.querySelector<HTMLButtonElement>('.banco__limpiar')!.click();
    await estable();

    expect(url()).toBe('/banco');
    expect(pantalla.form.controls.minUsos.value).toBe(0);
  });

  it('sin resultados explica por qué puede estar vacío', async () => {
    contenido = [];
    const { html } = await abrir('/banco?estado=HUERFANA&minUsos=1');

    expect(html.textContent).toContain('Ninguna pregunta coincide con estos filtros');
    expect(html.textContent).toContain('una pregunta huérfana nunca puede tener usos');
  });
});
