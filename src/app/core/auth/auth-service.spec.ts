import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { LoginResponse, UsuarioResponse } from '../models';
import { AuthService } from './auth-service';

/** Un JWT falso con el `exp` que queramos (la firma da igual: el front no la comprueba). */
function tokenQueCaducaEn(segundos: number): string {
  const exp = Math.floor(Date.now() / 1000) + segundos;
  const payload = btoa(JSON.stringify({ sub: 'user', rol: 'USER', exp }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `cabecera.${payload}.firma`;
}

const usuario: UsuarioResponse = {
  id: 1,
  nombre: 'Lucía',
  apellidos: 'Martín',
  username: 'user',
  email: 'user@opify.es',
  rol: 'USER',
  activo: true,
  fechaAlta: '2026-12-14T16:00:59',
  ultimoAcceso: null,
};

function crear() {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
  });
  return {
    auth: TestBed.inject(AuthService),
    http: TestBed.inject(HttpTestingController),
    router: TestBed.inject(Router),
  };
}

describe('AuthService', () => {
  beforeEach(() => localStorage.clear());

  it('sin nada guardado no hay sesión', () => {
    const { auth } = crear();
    expect(auth.estaLogueado()).toBe(false);
    expect(auth.usuario()).toBeNull();
    expect(auth.rol()).toBeNull();
  });

  it('login guarda token y usuario en localStorage y en las señales', () => {
    const { auth, http } = crear();
    const respuesta: LoginResponse = { token: tokenQueCaducaEn(3600), usuario };

    auth.login({ username: 'user', password: 'user1234' }).subscribe();
    const req = http.expectOne(`${environment.apiUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    req.flush(respuesta);

    expect(auth.estaLogueado()).toBe(true);
    expect(auth.token()).toBe(respuesta.token);
    expect(auth.rol()).toBe('USER');
    expect(localStorage.getItem('opify.token')).toBe(respuesta.token);
    expect(JSON.parse(localStorage.getItem('opify.usuario')!)).toEqual(usuario);
  });

  it('un login fallido no guarda nada', () => {
    const { auth, http } = crear();
    auth.login({ username: 'user', password: 'mal' }).subscribe({ error: () => {} });
    http.expectOne(`${environment.apiUrl}/auth/login`).flush(null, {
      status: 401,
      statusText: 'Unauthorized',
    });
    expect(auth.estaLogueado()).toBe(false);
    expect(localStorage.getItem('opify.token')).toBeNull();
  });

  it('registro crea la cuenta y después hace login con las mismas credenciales', () => {
    const { auth, http } = crear();
    auth
      .registro({
        nombre: 'Lucía',
        apellidos: 'Martín',
        username: 'user',
        email: 'user@opify.es',
        password: 'user1234',
        verifyPassword: 'user1234',
      })
      .subscribe();

    http
      .expectOne(`${environment.apiUrl}/auth/register`)
      .flush(usuario, { status: 201, statusText: 'Created' });
    const login = http.expectOne(`${environment.apiUrl}/auth/login`);
    expect(login.request.body).toEqual({ username: 'user', password: 'user1234' });
    login.flush({ token: tokenQueCaducaEn(3600), usuario });

    expect(auth.estaLogueado()).toBe(true);
  });

  it('recupera la sesión guardada al arrancar', () => {
    localStorage.setItem('opify.token', tokenQueCaducaEn(3600));
    localStorage.setItem('opify.usuario', JSON.stringify(usuario));
    const { auth } = crear();
    expect(auth.estaLogueado()).toBe(true);
    expect(auth.usuario()?.username).toBe('user');
  });

  it('un token caducado o mal formado no cuenta como sesión', () => {
    localStorage.setItem('opify.token', tokenQueCaducaEn(-10));
    expect(crear().auth.estaLogueado()).toBe(false);

    TestBed.resetTestingModule();
    localStorage.setItem('opify.token', 'esto-no-es-un-jwt');
    expect(crear().auth.estaLogueado()).toBe(false);
  });

  it('logout borra la sesión y lleva a /login', () => {
    localStorage.setItem('opify.token', tokenQueCaducaEn(3600));
    localStorage.setItem('opify.usuario', JSON.stringify(usuario));
    const { auth, router } = crear();
    const navegar = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    auth.logout();

    expect(auth.estaLogueado()).toBe(false);
    expect(auth.usuario()).toBeNull();
    expect(localStorage.getItem('opify.token')).toBeNull();
    expect(localStorage.getItem('opify.usuario')).toBeNull();
    expect(navegar).toHaveBeenCalledWith(['/login']);
  });

  it('actualizarUsuario cambia el usuario guardado y deja el token igual', () => {
    const token = tokenQueCaducaEn(3600);
    localStorage.setItem('opify.token', token);
    localStorage.setItem('opify.usuario', JSON.stringify(usuario));
    const { auth } = crear();
    const editado: UsuarioResponse = { ...usuario, email: 'nuevo@opify.es' };

    auth.actualizarUsuario(editado);

    expect(auth.usuario()).toEqual(editado);
    expect(JSON.parse(localStorage.getItem('opify.usuario')!)).toEqual(editado);
    expect(auth.token()).toBe(token);
    expect(localStorage.getItem('opify.token')).toBe(token);
  });

  it('rutaInicio según el rol', () => {
    const { auth } = crear();
    expect(auth.rutaInicio('USER')).toBe('/app/inicio');
    expect(auth.rutaInicio('ADMIN')).toBe('/admin/panel');
  });
});
