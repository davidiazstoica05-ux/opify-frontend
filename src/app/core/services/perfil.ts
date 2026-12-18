import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ChangePasswordRequest, UpdatePerfilRequest, UsuarioResponse } from '../models';

/**
 * Llamadas a la API del perfil del usuario conectado (U9 y U10). Sirven para USER y ADMIN,
 * salvo la baja, que es solo USER.
 *
 * Solo habla con la API: lo que pasa después con la sesión (guardar el usuario nuevo o cerrarla)
 * lo decide la pantalla llamando a AuthService.
 */
@Injectable({ providedIn: 'root' })
export class Perfil {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/auth`;

  /** U9: los datos del usuario del token, recién leídos del back. */
  obtener(): Observable<UsuarioResponse> {
    return this.http.get<UsuarioResponse>(`${this.url}/me`);
  }

  /** U9: cambia nombre, apellidos y email. Da 409 si el email ya lo usa otro usuario. */
  editar(datos: UpdatePerfilRequest): Observable<UsuarioResponse> {
    return this.http.put<UsuarioResponse>(`${this.url}/me`, datos);
  }

  /** U9: da 204, o 400 si la contraseña actual es incorrecta o las nuevas no coinciden. */
  cambiarPassword(datos: ChangePasswordRequest): Observable<void> {
    return this.http.put<void>(`${this.url}/password`, datos);
  }

  /** U10: baja de la cuenta (borrado lógico). Da 204, o 403 si es ADMIN. */
  darseDeBaja(): Observable<void> {
    return this.http.delete<void>(`${this.url}/me`);
  }
}
