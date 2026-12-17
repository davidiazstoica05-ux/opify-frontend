import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, switchMap, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginRequest, LoginResponse, RegisterRequest, Rol, UsuarioResponse } from '../models';

/** Claves de localStorage donde se guarda la sesión. */
const CLAVE_TOKEN = 'opify.token';
const CLAVE_USUARIO = 'opify.usuario';

/**
 * Sesión del usuario: login, registro, logout y quién está conectado.
 *
 * Es el ÚNICO sitio que sabe que la sesión vive en localStorage. El interceptor,
 * los guards y el layout le preguntan a él:
 *
 *   private readonly auth = inject(AuthService);
 *   this.auth.usuario();      // UsuarioResponse | null (signal)
 *   this.auth.rol();          // 'USER' | 'ADMIN' | null (signal)
 *   this.auth.estaLogueado(); // true si hay token y no ha caducado
 *
 * El token caduca a las 8 h (lo decide el back). localStorage hace que la sesión
 * sobreviva al cerrar el navegador hasta entonces.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly url = `${environment.apiUrl}/auth`;

  // Al arrancar la app se recupera la sesión que hubiera guardada.
  private readonly _token = signal<string | null>(localStorage.getItem(CLAVE_TOKEN));
  private readonly _usuario = signal<UsuarioResponse | null>(leerUsuarioGuardado());

  /** Token JWT actual (o null). Lo usa el jwtInterceptor. */
  readonly token = this._token.asReadonly();

  /** Usuario conectado (o null). Lo pinta el menú lateral. */
  readonly usuario = this._usuario.asReadonly();

  /** Rol del usuario conectado (o null). */
  readonly rol = computed<Rol | null>(() => this._usuario()?.rol ?? null);

  /**
   * true si hay token y aún no ha caducado.
   * Es un método y no un computed porque depende de la hora: el token puede
   * caducar sin que cambie ninguna señal.
   */
  estaLogueado(): boolean {
    const token = this._token();
    return token !== null && !estaCaducado(token);
  }

  /** POST /auth/login. Si va bien, guarda la sesión. Un 401 = credenciales incorrectas. */
  login(datos: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.url}/login`, datos)
      .pipe(tap((respuesta) => this.guardarSesion(respuesta)));
  }

  /**
   * POST /auth/register y, si va bien, login automático con las mismas credenciales
   * (el registro devuelve el usuario, pero no un token).
   */
  registro(datos: RegisterRequest): Observable<LoginResponse> {
    return this.http
      .post<UsuarioResponse>(`${this.url}/register`, datos)
      .pipe(switchMap(() => this.login({ username: datos.username, password: datos.password })));
  }

  /** Borra la sesión y lleva al login. No llama al back: con JWT no hay sesión en el servidor. */
  logout(): void {
    localStorage.removeItem(CLAVE_TOKEN);
    localStorage.removeItem(CLAVE_USUARIO);
    this._token.set(null);
    this._usuario.set(null);
    this.router.navigate(['/login']);
  }

  /**
   * Tras editar el perfil (U9): guarda el usuario nuevo para que el menú lateral lo pinte
   * y sobreviva a una recarga. No toca el token: el username y el rol no cambian.
   */
  actualizarUsuario(usuario: UsuarioResponse): void {
    localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
    this._usuario.set(usuario);
  }

  /** Página de inicio de cada rol: a donde se va tras el login o si se entra donde no toca. */
  rutaInicio(rol: Rol | null = this.rol()): string {
    return rol === 'ADMIN' ? '/admin/panel' : '/app/inicio';
  }

  private guardarSesion({ token, usuario }: LoginResponse): void {
    localStorage.setItem(CLAVE_TOKEN, token);
    localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
    this._token.set(token);
    this._usuario.set(usuario);
  }
}

function leerUsuarioGuardado(): UsuarioResponse | null {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_USUARIO) ?? 'null');
  } catch {
    return null; // JSON roto (alguien lo tocó a mano): como si no hubiera sesión
  }
}

/**
 * Un JWT son tres trozos en base64url separados por puntos: cabecera.payload.firma.
 * El payload NO está cifrado, así que podemos leer `exp` (segundos desde 1970).
 * No comprobamos la firma: eso lo hace el back. Esto solo evita usar un token ya caducado.
 */
function estaCaducado(token: string): boolean {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(payload)) as { exp?: number };
    return typeof exp !== 'number' || exp * 1000 <= Date.now();
  } catch {
    return true; // token mal formado: lo tratamos como caducado
  }
}
