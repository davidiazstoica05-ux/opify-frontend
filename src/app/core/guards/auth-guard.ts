import { CanActivateFn } from '@angular/router';

/**
 * Protege las rutas privadas: solo deja pasar si hay sesión iniciada.
 *
 * TODO (issue "Login + AuthService"): de momento deja pasar a todo el mundo para
 * que cada uno pueda maquetar su pantalla sin tener el login hecho. Cuando exista
 * AuthService:
 *   1. inject(AuthService) e inject(Router).
 *   2. Si hay token (y no ha caducado) -> return true.
 *   3. Si no -> return router.createUrlTree(['/login']).
 */
export const authGuard: CanActivateFn = () => {
  return true;
};
