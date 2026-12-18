import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse, Rol, UsuarioRequest, UsuarioResponse } from '../models';

/** Llamadas a la API de gestión de usuarios (A14–A17). Solo ADMIN. */
@Injectable({ providedIn: 'root' })
export class Usuarios {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/usuarios`;

  /** A14: una página de usuarios. Texto y rol son opcionales: vacíos no se envían. */
  listar(page: number, q: string, rol: Rol | null): Observable<PageResponse<UsuarioResponse>> {
    let params = new HttpParams().set('page', page);
    if (q) {
      params = params.set('q', q);
    }
    if (rol) {
      params = params.set('rol', rol);
    }
    return this.http.get<PageResponse<UsuarioResponse>>(this.url, { params });
  }

  /** A15 y A16 (editar). */
  obtener(id: number): Observable<UsuarioResponse> {
    return this.http.get<UsuarioResponse>(`${this.url}/${id}`);
  }

  /** A16 (crear). 201 con el usuario; 409 si el username o el email ya existen. */
  crear(usuario: UsuarioRequest): Observable<UsuarioResponse> {
    return this.http.post<UsuarioResponse>(this.url, usuario);
  }

  /** A16 (editar). Sin password = no se cambia. */
  editar(id: number, usuario: UsuarioRequest): Observable<UsuarioResponse> {
    return this.http.put<UsuarioResponse>(`${this.url}/${id}`, usuario);
  }

  /** A17. 204, o 409 si es uno mismo o si tiene realizaciones. */
  borrar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}