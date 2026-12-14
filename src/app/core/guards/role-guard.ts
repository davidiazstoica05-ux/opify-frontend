import { CanActivateFn } from '@angular/router';
import { Rol } from '../models';

/**
 * Protege las rutas por rol. Se usa en app.routes.ts así:
 *   { path: 'admin', canActivate: [authGuard, roleGuard], data: { roles: ['ADMIN'] }, ... }
 *
 * TODO (issue "Login + AuthService"): de momento deja pasar a todo el mundo.
 * Cuando exista AuthService:
 *   1. Leer los roles permitidos con route.data['roles'] as Rol[].
 *   2. Si el rol del usuario logueado está incluido -> true.
 *   3. Si no -> redirigir a su "home" (USER -> /app/inicio, ADMIN -> /admin/panel).
 */
export const roleGuard: CanActivateFn = (route) => {
  const rolesPermitidos = (route.data['roles'] ?? []) as Rol[];
  void rolesPermitidos; // se usará cuando implementemos la comprobación
  return true;
};
