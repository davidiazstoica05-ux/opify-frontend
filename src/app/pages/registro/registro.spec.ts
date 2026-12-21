import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Registro } from './registro';

const urlRegistro = `${environment.apiUrl}/auth/register`;
const urlLogin = `${environment.apiUrl}/auth/login`;

const validos: Record<string, string> = {
  nombre: 'Lucía',
  apellidos: 'Martín',
  username: 'luciamr',
  email: 'lucia@correo.es',
  password: 'secreta123',
  verifyPassword: 'secreta123',
};

async function crear() {
  TestBed.configureTestingModule({
    imports: [Registro],
    providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
  });
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  const fixture = TestBed.createComponent(Registro);
  await fixture.whenStable();
  const el: HTMLElement = fixture.nativeElement;

  async function escribir(id: string, valor: string) {
    const campo = el.querySelector<HTMLInputElement>(`#${id}`)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
    campo.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  }

  async function enviar(cambios: Record<string, string> = {}, aceptar = true) {
    for (const [id, valor] of Object.entries({ ...validos, ...cambios })) {
      await escribir(id, valor);
    }
    if (aceptar) {
      el.querySelector<HTMLInputElement>('[type=checkbox]')!.click();
    }
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  const errores = () => [...el.querySelectorAll('.error-campo')].map((e) => e.textContent);

  return {
    fixture,
    el,
    escribir,
    enviar,
    errores,
    navegar,
    http: TestBed.inject(HttpTestingController),
  };
}

describe('Registro', () => {
  beforeEach(() => localStorage.clear());

  it('aplica las reglas del back y no llama a la API si fallan', async () => {
    const { enviar, errores, http } = await crear();
    await enviar({ username: 'ab', email: 'mal', password: 'corta', verifyPassword: 'corta' });
    http.expectNone(urlRegistro);
    expect(errores()).toEqual([
      'Mínimo 3 caracteres.',
      'Introduce un email válido.',
      'Mínimo 8 caracteres.',
    ]);
  });

  it('exige los apellidos', async () => {
    const { enviar, errores, http } = await crear();
    await enviar({ apellidos: '' });
    http.expectNone(urlRegistro);
    expect(errores()).toEqual(['Este campo es obligatorio.']);
  });

  it('exige aceptar las condiciones', async () => {
    const { enviar, errores, http } = await crear();
    await enviar({}, false);
    http.expectNone(urlRegistro);
    expect(errores()).toEqual(['Este campo es obligatorio.']);
  });

  it('avisa si las contraseñas no coinciden, también al cambiar la primera', async () => {
    const { escribir, errores } = await crear();
    await escribir('password', 'secreta123');
    await escribir('verifyPassword', 'secreta123');
    expect(errores()).toEqual([]);

    await escribir('password', 'otra-distinta');
    expect(errores()).toEqual(['Las contraseñas no coinciden.']);
  });

  it('registra, hace login y va a /app/inicio sin enviar las condiciones', async () => {
    const { enviar, http, navegar } = await crear();
    await enviar();

    const registro = http.expectOne(urlRegistro);
    expect(registro.request.body).toEqual({
      nombre: 'Lucía',
      apellidos: 'Martín',
      username: 'luciamr',
      email: 'lucia@correo.es',
      password: 'secreta123',
      verifyPassword: 'secreta123',
    });
    registro.flush({}, { status: 201, statusText: 'Created' });
    http.expectOne(urlLogin).flush({ token: 'a.b.c', usuario: { rol: 'USER' } });

    expect(navegar).toHaveBeenCalledWith('/app/inicio');
  });

  it('un 409 se muestra como error del formulario', async () => {
    const { fixture, el, enviar, http } = await crear();
    await enviar();
    http
      .expectOne(urlRegistro)
      .flush(
        { title: 'Conflicto', status: 409, detail: 'Ya existe un usuario con ese email' },
        { status: 409, statusText: 'Conflict' },
      );
    await fixture.whenStable();
    expect(el.querySelector('.error-formulario')?.textContent).toContain('ese email');
  });

  it('un 400 del back se pinta debajo del campo', async () => {
    const { fixture, enviar, errores, http } = await crear();
    await enviar();
    http.expectOne(urlRegistro).flush(
      {
        title: 'Datos no válidos',
        status: 400,
        errores: [{ campo: 'username', mensaje: 'no debe estar vacío' }],
      },
      { status: 400, statusText: 'Bad Request' },
    );
    await fixture.whenStable();
    expect(errores()).toEqual(['no debe estar vacío']);
  });
});
