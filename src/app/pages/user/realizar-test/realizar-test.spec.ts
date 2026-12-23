import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { RealizarTest } from './realizar-test';

const url = `${environment.apiUrl}/tests/1/realizaciones`;
const opciones = [
  { id: 10, orden: 1, texto: 'A' },
  { id: 11, orden: 2, texto: 'B' },
];
const pregunta = { orden: 1, enunciado: '¿?', puntuacion: 1, multiple: false, opciones };
const realizacion = {
  id: 5,
  testId: 1,
  testNombre: 'Test',
  fechaInicio: '2026-12-21T10:00:00',
  tiempoLimiteMin: 30,
  preguntas: [
    { ...pregunta, preguntaId: 1 },
    { ...pregunta, preguntaId: 2, opciones: [{ id: 20, orden: 1, texto: 'C' }] },
  ],
};

describe('RealizarTest: test a medias', () => {
  let http: HttpTestingController;

  /** Abre la app de cero, como al recargar: solo se conserva localStorage. */
  function abrir(): RealizarTest {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: '**', children: [] }]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '1' }) } },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(RealizarTest);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  /** Empieza el test, marca una opción y pasa a la segunda pregunta. */
  function empezar(): RealizarTest {
    const pantalla = abrir();
    http.expectOne(url).flush(realizacion);
    pantalla.marcar(realizacion.preguntas[0], 11);
    pantalla.siguiente();
    return pantalla;
  }

  function entrar(usuarioId: number): void {
    localStorage.setItem('opify.usuario', JSON.stringify({ id: usuarioId }));
  }

  beforeEach(() => {
    localStorage.clear();
    entrar(1);
  });
  afterEach(() => localStorage.clear());

  it('al recargar sigue en la misma pregunta con lo marcado', () => {
    empezar();

    const pantalla = abrir();

    http.expectNone(url); // no empieza otra realización
    expect(pantalla.marcadas).toEqual([11]);
    expect(pantalla.actual).toBe(1);
  });

  it('el tiempo se para mientras no se está en el test', () => {
    vi.useFakeTimers();
    const pantalla = empezar();
    vi.advanceTimersByTime(10_000); // 10 s haciendo el test
    pantalla.ngOnDestroy(); // sale
    vi.advanceTimersByTime(60_000); // 1 min fuera

    expect(abrir().segundos()).toBe(30 * 60 - 10);
    vi.useRealTimers();
  });

  it('otro usuario no ve el test a medias y su dueño lo recupera al volver', () => {
    empezar();

    entrar(2);
    abrir();
    http.expectOne(url); // empieza el suyo de cero

    entrar(1);
    expect(abrir().marcadas).toEqual([11]);
  });

  it('al entregar se borra el progreso', () => {
    empezar().enviar();
    http.expectOne(`${environment.apiUrl}/realizaciones/5/finalizar`).flush({});

    abrir();
    http.expectOne(url);
  });
});
