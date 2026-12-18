import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/auth/auth-service';
import { Rol, UsuarioResponse } from '../../core/models';
import { MiPerfil } from './mi-perfil';

const url = `${environment.apiUrl}/auth`;

function usuarioDePrueba(rol: Rol): UsuarioResponse {
  return {
    id: 1,
    nombre: 'Lucía',
    apellidos: 'Martín Ruiz',
    username: 'lucia',
    email: 'lucia@correo.es',
    rol,
    activo: true,
    fechaAlta: '2026-10-02T10:00:00',
    ultimoAcceso: null,
  };
}

/** Monta la pantalla con una sesión del rol indicado y responde al GET /auth/me. */
async function crear(rol: Rol = 'USER') {
  const usuario = usuarioDePrueba(rol);
  // AuthService lee la sesión de localStorage al crearse: de ahí sale el rol.
  localStorage.setItem('opify.usuario', JSON.stringify(usuario));

  TestBed.configureTestingModule({
    imports: [MiPerfil],
    providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
  });
  const http = TestBed.inject(HttpTestingController);
  const auth = TestBed.inject(AuthService);
  const fixture = TestBed.createComponent(MiPerfil);
  const el: HTMLElement = fixture.nativeElement;

  http.expectOne(`${url}/me`).flush(usuario);
  await fixture.whenStable();

  function escribir(selector: string, valor: string, raiz: ParentNode = el) {
    const input = raiz.querySelector<HTMLInputElement>(selector)!;
    input.value = valor;
    input.dispatchEvent(new Event('input'));
  }

  async function enviar(form: 'datos' | 'password') {
    const formularios = el.querySelectorAll('form');
    formularios[form === 'datos' ? 0 : 1].dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  return { fixture, el, http, auth, usuario, escribir, enviar };
}

/** El diálogo lo pinta el CDK al final del <body>, no dentro del componente. */
function overlay(): HTMLElement {
  return document.querySelector<HTMLElement>('.cdk-overlay-container')!;
}

function botonDelDialogo(texto: string): HTMLButtonElement {
  return Array.from(overlay().querySelectorAll('button')).find(
    (b) => b.textContent?.trim() === texto,
  )!;
}

describe('MiPerfil', () => {
  beforeEach(() => localStorage.clear());

  it('pinta los datos del GET /auth/me', async () => {
    const { el } = await crear();

    expect(el.textContent).toContain('Lucía Martín Ruiz');
    expect(el.textContent).toContain('USUARIO');
    expect(el.textContent).toContain('Miembro desde el 02/10/2026');
    expect(el.querySelector<HTMLInputElement>('#nombre')!.value).toBe('Lucía');
    expect(el.querySelector<HTMLInputElement>('#username')!.readOnly).toBe(true);
  });

  it('guardar envía los datos recortados y actualiza la sesión', async () => {
    const { http, auth, usuario, escribir, enviar } = await crear();

    escribir('#nombre', '  Lucía María ');
    escribir('#apellidos', '  Martín  ');
    await enviar('datos');

    const req = http.expectOne(`${url}/me`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({
      nombre: 'Lucía María',
      apellidos: 'Martín',
      email: 'lucia@correo.es',
    });
    const editado = { ...usuario, nombre: 'Lucía María', apellidos: 'Martín' };
    req.flush(editado);

    expect(auth.usuario()).toEqual(editado);
  });

  it('sin apellidos no llama a la API y avisa de que es obligatorio', async () => {
    const { el, http, escribir, enviar } = await crear();

    escribir('#apellidos', '');
    await enviar('datos');

    http.expectNone(`${url}/me`);
    const campoApellidos = el.querySelector('#apellidos')!.closest('.campo')!;
    expect(campoApellidos.textContent).toContain('Este campo es obligatorio.');
  });

  it('un 409 pinta el error debajo del email', async () => {
    const { fixture, el, http, escribir, enviar } = await crear();

    escribir('#email', 'user@opify.es');
    await enviar('datos');
    http
      .expectOne(`${url}/me`)
      .flush(
        { status: 409, title: 'Conflicto', detail: 'El email ya está en uso' },
        { status: 409, statusText: 'Conflict' },
      );
    await fixture.whenStable();

    const campoEmail = el.querySelector('#email')!.closest('.campo')!;
    expect(campoEmail.textContent).toContain('El email ya está en uso');
  });

  it('una contraseña actual incorrecta pinta el mensaje del back', async () => {
    const { fixture, el, http, escribir, enviar } = await crear();

    escribir('#oldPassword', 'mala');
    escribir('#newPassword', 'nueva1234');
    escribir('#verifyNewPassword', 'nueva1234');
    await enviar('password');

    const req = http.expectOne(`${url}/password`);
    expect(req.request.method).toBe('PUT');
    req.flush(
      { status: 400, title: 'Petición incorrecta', detail: 'La contraseña actual no es correcta' },
      { status: 400, statusText: 'Bad Request' },
    );
    await fixture.whenStable();

    expect(el.querySelector('.perfil__error')!.textContent).toContain(
      'La contraseña actual no es correcta',
    );
  });

  it('si las nuevas contraseñas no coinciden no llama a la API', async () => {
    const { el, http, escribir, enviar } = await crear();

    escribir('#oldPassword', 'user1234');
    escribir('#newPassword', 'nueva1234');
    escribir('#verifyNewPassword', 'otra1234');
    await enviar('password');

    http.expectNone(`${url}/password`);
    expect(el.textContent).toContain('Las contraseñas no coinciden.');
  });

  it('la baja pide escribir ELIMINAR, llama a DELETE /auth/me y cierra la sesión', async () => {
    const { fixture, el, http, auth, escribir } = await crear();
    const logout = vi.spyOn(auth, 'logout').mockImplementation(() => {});

    el.querySelector<HTMLButtonElement>('.perfil__peligro button')!.click();
    await fixture.whenStable();

    expect(botonDelDialogo('Sí, eliminar').disabled).toBe(true);
    escribir('#confirmar-borrado-palabra', 'ELIMINAR', overlay());
    await fixture.whenStable();
    botonDelDialogo('Sí, eliminar').click();

    const req = http.expectOne(`${url}/me`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });

    expect(logout).toHaveBeenCalled();
  });

  it('un ADMIN no ve la zona de baja', async () => {
    const { el } = await crear('ADMIN');

    expect(el.textContent).toContain('ADMIN');
    expect(el.querySelector('.perfil__peligro')).toBeNull();
  });
});
