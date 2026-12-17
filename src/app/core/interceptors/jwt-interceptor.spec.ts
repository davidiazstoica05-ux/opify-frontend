import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth-service';
import { jwtInterceptor } from './jwt-interceptor';

const api = environment.apiUrl;

/** AuthService falso: solo lo que usa el interceptor. */
function crear(token: string | null) {
  const auth = { token: signal(token).asReadonly(), logout: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([jwtInterceptor])),
      provideHttpClientTesting(),
      { provide: AuthService, useValue: auth },
    ],
  });
  return {
    auth,
    httpClient: TestBed.inject(HttpClient),
    http: TestBed.inject(HttpTestingController),
  };
}

describe('jwtInterceptor', () => {
  it('añade el Bearer en las peticiones a la API', () => {
    const { httpClient, http } = crear('abc.def.ghi');
    httpClient.get(`${api}/tests`).subscribe();
    const req = http.expectOne(`${api}/tests`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer abc.def.ghi');
  });

  it('sin token no añade cabecera', () => {
    const { httpClient, http } = crear(null);
    httpClient.get(`${api}/tests`).subscribe();
    expect(http.expectOne(`${api}/tests`).request.headers.has('Authorization')).toBe(false);
  });

  it('no manda el token a otros dominios', () => {
    const { httpClient, http } = crear('abc.def.ghi');
    httpClient.get('https://otra-api.com/datos').subscribe();
    const req = http.expectOne('https://otra-api.com/datos');
    expect(req.request.headers.has('Authorization')).toBe(false);
  });

  it('un 401 de la API cierra la sesión y el error llega a quien llamó', () => {
    const { auth, httpClient, http } = crear('caducado');
    const error = vi.fn();
    httpClient.get(`${api}/tests`).subscribe({ error });

    http.expectOne(`${api}/tests`).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(auth.logout).toHaveBeenCalled();
    expect(error).toHaveBeenCalled();
  });

  it('el 401 del login (credenciales incorrectas) NO cierra sesión', () => {
    const { auth, httpClient, http } = crear(null);
    httpClient.post(`${api}/auth/login`, {}).subscribe({ error: () => {} });
    http.expectOne(`${api}/auth/login`).flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(auth.logout).not.toHaveBeenCalled();
  });

  it('otros errores (403, 500...) no cierran sesión', () => {
    const { auth, httpClient, http } = crear('abc.def.ghi');
    httpClient.get(`${api}/admin/resumen`).subscribe({ error: () => {} });
    http.expectOne(`${api}/admin/resumen`).flush(null, { status: 403, statusText: 'Forbidden' });
    expect(auth.logout).not.toHaveBeenCalled();
  });
});
