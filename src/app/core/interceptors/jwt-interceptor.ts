import { HttpInterceptorFn } from '@angular/common/http';

/**
 * Interceptor funcional: se ejecuta en TODAS las peticiones de HttpClient.
 * Ya está registrado en app.config.ts, así que solo hay que completarlo.
 *
 * TODO (issue "Login + AuthService"):
 *   1. Leer el token guardado (AuthService o localStorage).
 *   2. Si hay token y la petición va a environment.apiUrl, clonar la petición
 *      añadiendo la cabecera:  Authorization: Bearer <token>
 *      (las HttpRequest son inmutables: hay que usar req.clone({ setHeaders: ... })).
 *   3. Opcional: con catchError, si la API responde 401 -> cerrar sesión e ir a /login.
 */
export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req);
};
