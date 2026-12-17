import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth/auth-service';

/**
 * Lo contrario de authGuard, para /login y /registro: si ya hay sesión,
 * no tiene sentido enseñarlos, así que manda al inicio de su rol.
 */
export const invitadoGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (!auth.estaLogueado()) {
    return true;
  }
  return inject(Router).parseUrl(auth.rutaInicio());
};
