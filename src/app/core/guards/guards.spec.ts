import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { AuthService } from '../auth/auth-service';
import { Rol } from '../models';
import { authGuard } from './auth-guard';
import { invitadoGuard } from './invitado-guard';
import { roleGuard } from './role-guard';

/** AuthService falso con la sesión que queramos. */
function crear(logueado: boolean, rol: Rol | null) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      {
        provide: AuthService,
        useValue: {
          estaLogueado: () => logueado,
          rol: signal(rol).asReadonly(),
          rutaInicio: (r: Rol | null = rol) => (r === 'ADMIN' ? '/admin/panel' : '/app/inicio'),
        },
      },
    ],
  });
}

/** Ejecuta un guard funcional como lo haría el router (dentro del inyector). */
function ejecutar(guard: CanActivateFn, roles: Rol[] = [], url = '/app/tests') {
  const route = { data: { roles } } as unknown as ActivatedRouteSnapshot;
  const state = { url } as RouterStateSnapshot;
  return TestBed.runInInjectionContext(() => guard(route, state));
}

/** Convierte el resultado (true o UrlTree) en algo fácil de comparar. */
function destino(resultado: ReturnType<CanActivateFn>): true | string {
  return resultado instanceof UrlTree
    ? TestBed.inject(Router).serializeUrl(resultado)
    : (resultado as true);
}

describe('authGuard', () => {
  it('con sesión deja pasar', () => {
    crear(true, 'USER');
    expect(destino(ejecutar(authGuard))).toBe(true);
  });

  it('sin sesión manda a /login recordando a dónde iba', () => {
    crear(false, null);
    expect(destino(ejecutar(authGuard, [], '/app/tests'))).toBe('/login?returnUrl=%2Fapp%2Ftests');
  });
});

describe('roleGuard', () => {
  it('deja pasar si el rol está permitido', () => {
    crear(true, 'ADMIN');
    expect(destino(ejecutar(roleGuard, ['ADMIN']))).toBe(true);
  });

  it('un USER en /admin vuelve a su inicio', () => {
    crear(true, 'USER');
    expect(destino(ejecutar(roleGuard, ['ADMIN']))).toBe('/app/inicio');
  });

  it('un ADMIN en /app vuelve a su panel', () => {
    crear(true, 'ADMIN');
    expect(destino(ejecutar(roleGuard, ['USER']))).toBe('/admin/panel');
  });

  it('sin rol conocido manda a /login (y no entra en bucle)', () => {
    crear(true, null);
    expect(destino(ejecutar(roleGuard, ['USER']))).toBe('/login');
  });
});

describe('invitadoGuard', () => {
  it('sin sesión deja ver login y registro', () => {
    crear(false, null);
    expect(destino(ejecutar(invitadoGuard))).toBe(true);
  });

  it('con sesión manda al inicio de su rol', () => {
    crear(true, 'ADMIN');
    expect(destino(ejecutar(invitadoGuard))).toBe('/admin/panel');
  });
});
