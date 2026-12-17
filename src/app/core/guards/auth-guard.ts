import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth/auth-service';

/**
 * Protege las rutas privadas (/app y /admin): solo deja pasar si hay sesión y el
 * token no ha caducado. Si no, manda a /login?returnUrl=<a donde quería ir>,
 * para que el login le devuelva ahí al entrar.
 *
 * Devolver un UrlTree (y no llamar a router.navigate) es la forma recomendada:
 * el router cancela esta navegación y empieza la nueva él solo.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  if (inject(AuthService).estaLogueado()) {
    return true;
  }
  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};
