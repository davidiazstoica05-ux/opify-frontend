import { Rol } from './enums';

/** Fechas: llegan como string ISO ("2026-12-14T16:00:59"). */
export interface UsuarioResponse {
  id: number;
  nombre: string;
  apellidos: string;
  username: string;
  email: string;
  rol: Rol;
  activo: boolean;
  fechaAlta: string;
  ultimoAcceso: string | null;
}

/** El USER edita su perfil (U9). */
export interface UpdatePerfilRequest {
  nombre: string;
  apellidos: string;
  email: string;
}

/** El ADMIN crea o edita usuarios (A16). Al editar, password vacío = no se cambia y username se ignora. */
export interface UsuarioRequest {
  nombre: string;
  apellidos: string;
  username: string;
  email: string;
  password?: string;
  rol: Rol;
  activo: boolean;
}
