import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Directive, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { ChartData, ChartOptions } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import { environment } from '../../../../environments/environment';
import { Avisos } from '../../../core/errores/avisos';
import { AdminResumenResponse } from '../../../core/models';
import { PanelAdmin } from './panel-admin';

const url = `${environment.apiUrl}/admin/resumen`;

/** jsdom no sabe dibujar en un canvas: esta directiva ocupa el sitio de la de ng2-charts. */
@Directive({ selector: 'canvas[baseChart]' })
class GraficaFalsa {
  readonly type = input<string>();
  readonly data = input<ChartData<'line'>>();
  readonly options = input<ChartOptions<'line'>>();
}

function resumenDePrueba(cambios: Partial<AdminResumenResponse> = {}): AdminResumenResponse {
  return {
    totalUsuarios: 8,
    usuariosNuevosMes: 2,
    totalTests: 5,
    testsPublicados: 3,
    totalPreguntas: 1204,
    mediaOpciones: 3.75,
    totalRealizaciones: 30,
    realizacionesMes: 12,
    notaMediaMes: 7.5,
    realizacionesPorDia: [
      { fecha: '2026-12-17', total: 0 },
      { fecha: '2026-12-18', total: 4 },
    ],
    testsMasRealizados: [{ testId: 1, nombre: 'Constitución Española', total: 1 }],
    ultimosUsuarios: [
      {
        id: 3,
        nombre: 'Lucía',
        apellidos: 'García',
        username: 'lucia',
        email: 'lucia@correo.es',
        rol: 'USER',
        activo: true,
        fechaAlta: '2026-12-10T10:00:00',
        ultimoAcceso: null,
      },
    ],
    ...cambios,
  };
}

/** Monta el panel y deja la petición sin responder. */
function crear() {
  TestBed.configureTestingModule({
    imports: [PanelAdmin],
    providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
  });
  TestBed.overrideComponent(PanelAdmin, {
    remove: { imports: [BaseChartDirective] },
    add: { imports: [GraficaFalsa] },
  });
  const http = TestBed.inject(HttpTestingController);
  const fixture = TestBed.createComponent(PanelAdmin);
  const el: HTMLElement = fixture.nativeElement;
  fixture.detectChanges();

  /** El texto visible, con los espacios y saltos de línea de la plantilla juntados. */
  const texto = () => el.textContent!.replace(/\s+/g, ' ');

  async function responder(resumen = resumenDePrueba()) {
    http.expectOne(url).flush(resumen);
    await fixture.whenStable();
  }

  return { fixture, el, http, texto, responder };
}

describe('PanelAdmin', () => {
  it('muestra "Cargando…" hasta que responde el back', () => {
    const { texto, http } = crear();

    expect(texto()).toContain('Cargando…');
    http.expectOne(url);
  });

  it('pinta las tarjetas, calculando los borradores', async () => {
    const { texto, responder } = crear();

    await responder();

    expect(texto()).toContain('+2 este mes');
    expect(texto()).toContain('3 publicados · 2 borradores');
    expect(texto()).toContain('media de 3,75 respuestas');
    expect(texto()).toContain('1.204');
    expect(texto()).toContain('nota media 7,5');
  });

  it('pinta una raya si este mes no hay nota media, y un 0 si la media es 0', async () => {
    const sinNota = crear();
    await sinNota.responder(resumenDePrueba({ notaMediaMes: null }));
    expect(sinNota.texto()).toContain('nota media —');

    TestBed.resetTestingModule();

    const conCero = crear();
    await conCero.responder(resumenDePrueba({ notaMediaMes: 0 }));
    expect(conCero.texto()).toContain('nota media 0,0');
  });

  it('lista los tests más realizados y los últimos usuarios', async () => {
    const { texto, responder } = crear();

    await responder();

    expect(texto()).toContain('Constitución Española1');
    expect(texto()).toContain('USUARIO');
    expect(texto()).toContain('lucia@correo.es');
    expect(texto()).toContain('10/12/2026');
    expect(texto()).not.toContain('null');
  });

  it('avisa cuando las listas están vacías', async () => {
    const { texto, responder } = crear();

    await responder(resumenDePrueba({ testsMasRealizados: [], ultimosUsuarios: [] }));

    expect(texto()).toContain('Este mes todavía no se ha realizado ningún test.');
    expect(texto()).toContain('Todavía no hay usuarios.');
  });

  it('pasa a la gráfica un punto por día y lo describe en texto', async () => {
    const { fixture, el, responder } = crear();

    await responder();

    const grafica = fixture.debugElement
      .query(By.directive(GraficaFalsa))
      .injector.get(GraficaFalsa);
    expect(grafica.data()?.labels).toEqual(['17/12', '18/12']);
    expect(grafica.data()?.datasets[0].data).toEqual([0, 4]);
    expect(el.querySelector('canvas')!.getAttribute('aria-label')).toBe(
      'Realizaciones por día. 17/12: 0, 18/12: 4',
    );
  });

  it('enlaza a las gestiones como en A1', async () => {
    const { el, responder } = crear();

    await responder();

    const rutas = Array.from(el.querySelectorAll('a'), (a) => a.getAttribute('href'));
    expect(rutas).toEqual([
      '/admin/usuarios/nuevo',
      '/admin/tests/nuevo',
      '/admin/usuarios',
      '/admin/usuarios/3',
    ]);
  });

  it('si falla avisa, mantiene los botones y permite reintentar', async () => {
    const { fixture, el, http, texto, responder } = crear();

    http.expectOne(url).flush(null, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();

    expect(TestBed.inject(Avisos).actual()?.tipo).toBe('error');
    expect(texto()).toContain('No se ha podido cargar el resumen.');
    expect(el.querySelectorAll('.panel__acciones a').length).toBe(2);

    el.querySelector<HTMLButtonElement>('.panel__error button')!.click();
    await responder();

    expect(texto()).toContain('+2 este mes');
    expect(texto()).not.toContain('No se ha podido cargar el resumen.');
  });
});
