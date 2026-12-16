import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth/auth-service';
import { Rol } from '../models';

/**
 * Protege las rutas por rol. Se usa en app.routes.ts DESPUÉS de authGuard:
 *   { path: 'admin', canActivate: [authGuard, roleGuard], data: { roles: ['ADMIN'] }, ... }
 *
 * Si el rol del usuario está en `data.roles`, pasa. Si no, lo manda a su inicio
 * (un USER que escribe /admin/... acaba en /app/inicio y al revés).
 *
 * Ojo: esto solo es comodidad para el usuario. La seguridad de verdad la pone el back
 * con @PreAuthorize: aunque alguien se salte el guard, la API le responde 403.
 */
export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const rolesPermitidos = (route.data['roles'] ?? []) as Rol[];
  const rol = auth.rol();

  if (rol === null) {
    // Hay token pero no sabemos quién es (localStorage incompleto): mejor volver a entrar.
    // Si lo mandáramos a rutaInicio(), este mismo guard lo rechazaría otra vez: bucle infinito.
    return router.createUrlTree(['/login']);
  }
  if (rolesPermitidos.includes(rol)) {
    return true;
  }
  return router.parseUrl(auth.rutaInicio(rol));
};
