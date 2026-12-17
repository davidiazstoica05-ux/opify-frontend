import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth-service';

/**
 * Interceptor funcional: se ejecuta en TODAS las peticiones de HttpClient
 * (está registrado en app.config.ts).
 *
 * 1. Si la petición va a nuestra API y hay token, añade `Authorization: Bearer <token>`.
 *    Las HttpRequest son inmutables: por eso se clona con req.clone({ setHeaders }).
 * 2. Si la API responde 401 (token caducado, manipulado o usuario desactivado),
 *    cierra la sesión y lleva a /login. Excepción: el 401 de /auth/login significa
 *    "usuario o contraseña incorrectos" y lo pinta el formulario de login.
 *
 * El error se relanza siempre, para que quien hizo la petición también se entere.
 */
export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  // Peticiones a otros sitios (p. ej. una API externa): ni token ni logout.
  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const auth = inject(AuthService);
  const token = auth.token();
  const peticion = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(peticion).pipe(
    catchError((err: unknown) => {
      const esLogin = req.url === `${environment.apiUrl}/auth/login`;
      if (err instanceof HttpErrorResponse && err.status === 401 && !esLogin) {
        auth.logout();
      }
      return throwError(() => err);
    }),
  );
};
