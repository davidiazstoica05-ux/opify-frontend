import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { DetalleUsuario } from './detalle-usuario';

const base = environment.apiUrl;

function realizacion(id: number, nota: number, estado = 'FINALIZADA') {
  return {
    id,
    testNombre: `Test ${id}`,
    estado,
    nota,
    fechaInicio: '2026-12-10T10:00:00',
    fechaFin: estado === 'FINALIZADA' ? '2026-12-10T10:45:00' : null,
  };
}

describe('DetalleUsuario', () => {
  it('junta todas las páginas y calcula las cifras con las finalizadas', async () => {
    TestBed.configureTestingModule({
      imports: [DetalleUsuario],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(DetalleUsuario);
    fixture.componentRef.setInput('id', '2');
    await fixture.whenStable();

    http.expectOne(`${base}/usuarios/2`).flush({
      id: 2,
      nombre: 'Lucía',
      apellidos: 'Martín Ruiz',
      username: 'luciamr',
      email: 'lucia@correo.es',
      rol: 'USER',
      activo: true,
      fechaAlta: '2026-10-02T09:00:00',
      ultimoAcceso: null,
    });
    const pedir = (page: number) =>
      http.expectOne(
        (r) =>
          r.url === `${base}/admin/realizaciones` &&
          r.params.get('usuarioId') === '2' &&
          r.params.get('page') === `${page}`,
      );
    pedir(0).flush({ content: [realizacion(1, 9)], page: 0, last: false });
    pedir(1).flush({
      content: [realizacion(2, 4), realizacion(3, 0, 'EN_CURSO')],
      page: 1,
      last: true,
    });
    await fixture.whenStable();

    const el: HTMLElement = fixture.nativeElement;
    const cifras = [...el.querySelectorAll('.cifra__valor')].map((e) => e.textContent?.trim());
    expect(cifras).toEqual(['3', '6,5', '2 h']);
    expect(el.querySelectorAll('tbody tr').length).toBe(3);
    // La que está en curso no tiene corrección que ver
    expect(el.querySelectorAll('tbody .btn-icono').length).toBe(2);
    http.verify();
  });
});
