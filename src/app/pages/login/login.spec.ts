import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Avisos } from '../../core/errores/avisos';
import { Login } from './login';

const url = `${environment.apiUrl}/auth/login`;

async function crear() {
  TestBed.configureTestingModule({
    imports: [Login],
    providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
  });
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  const fixture = TestBed.createComponent(Login);
  await fixture.whenStable();
  const el: HTMLElement = fixture.nativeElement;

  /** Escribe en los dos campos y envía el formulario. */
  async function enviar(username: string, password: string) {
    for (const [id, valor] of [
      ['username', username],
      ['password', password],
    ]) {
      const campo = el.querySelector<HTMLInputElement>(`#${id}`)!;
      campo.value = valor;
      campo.dispatchEvent(new Event('input'));
    }
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  return { fixture, el, enviar, navegar, http: TestBed.inject(HttpTestingController) };
}

const respuesta = { token: 'a.b.c', usuario: { rol: 'ADMIN' } };

describe('Login', () => {
  beforeEach(() => localStorage.clear());

  it('con campos vacíos no llama a la API y muestra los errores', async () => {
    const { el, enviar, http } = await crear();
    await enviar('', '');
    http.expectNone(url);
    expect(el.querySelectorAll('.error-campo').length).toBe(2);
  });

  it('al entrar va al inicio de su rol', async () => {
    const { enviar, http, navegar } = await crear();
    await enviar('admin', 'admin1234');
    const req = http.expectOne(url);
    expect(req.request.body).toEqual({ username: 'admin', password: 'admin1234' });
    req.flush(respuesta);
    expect(navegar).toHaveBeenCalledWith('/admin/panel');
  });

  it('si venía de otra página vuelve a ella (returnUrl)', async () => {
    const { fixture, enviar, http, navegar } = await crear();
    fixture.componentRef.setInput('returnUrl', '/admin/tests');
    await enviar('admin', 'admin1234');
    http.expectOne(url).flush(respuesta);
    expect(navegar).toHaveBeenCalledWith('/admin/tests');
  });

  it('un 401 muestra el mensaje del back en el formulario', async () => {
    const { fixture, el, enviar, http, navegar } = await crear();
    await enviar('user', 'mal');
    http
      .expectOne(url)
      .flush(
        {
          title: 'Credenciales incorrectas',
          status: 401,
          detail: 'Usuario o contraseña incorrectos',
        },
        { status: 401, statusText: 'Unauthorized' },
      );
    await fixture.whenStable();
    expect(el.querySelector('.error-formulario')?.textContent).toContain(
      'Usuario o contraseña incorrectos',
    );
    expect(el.querySelector<HTMLButtonElement>('[type=submit]')!.disabled).toBe(false);
    expect(navegar).not.toHaveBeenCalled();
  });

  it('otros errores van al aviso general', async () => {
    const { enviar, http } = await crear();
    await enviar('user', 'user1234');
    http.expectOne(url).flush(null, { status: 500, statusText: 'Server Error' });
    expect(TestBed.inject(Avisos).actual()?.tipo).toBe('error');
  });

  it('el botón del ojo muestra y oculta la contraseña', async () => {
    const { fixture, el } = await crear();
    const campo = el.querySelector<HTMLInputElement>('#password')!;
    expect(campo.type).toBe('password');
    el.querySelector<HTMLButtonElement>('.contrasena__ver')!.click();
    await fixture.whenStable();
    expect(campo.type).toBe('text');
  });
});
