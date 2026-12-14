import { UsuarioResponse } from './usuario';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  usuario: UsuarioResponse;
}

export interface RegisterRequest {
  nombre: string;
  apellidos?: string;
  username: string;
  email: string;
  password: string;
  verifyPassword: string;
}

export interface ChangePasswordRequest {
  oldPassword: string;
  newPassword: string;
  verifyNewPassword: string;
}
