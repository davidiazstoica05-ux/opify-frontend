import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth-service';
import { Avisos } from '../../core/errores/avisos';
import { mensajeDeError } from '../../core/errores/problem-details';
import { UsuarioResponse } from '../../core/models';
import { Perfil } from '../../core/services/perfil';

/**
 * Pantalla "Mi perfil" (Figma: U9 y U10). La usan los dos roles: /app/perfil y /admin/perfil.
 * El rol sale de la sesión (AuthService): roleGuard ya asegura que coincide con el de la ruta.
 */
@Component({
  selector: 'app-mi-perfil',
  imports: [DatePipe],
  templateUrl: './mi-perfil.html',
  styleUrl: './mi-perfil.scss',
})
export class MiPerfil {
  private readonly auth = inject(AuthService);
  private readonly perfil = inject(Perfil);
  private readonly avisos = inject(Avisos);

  /** Los datos del back (GET /auth/me). null mientras carga. */
  protected readonly usuario = signal<UsuarioResponse | null>(null);

  /** Solo el USER puede darse de baja: el back responde 403 a un ADMIN. */
  protected readonly esAdmin = computed(() => this.auth.rol() === 'ADMIN');

  protected readonly nombreCompleto = computed(() => {
    const u = this.usuario();
    return [u?.nombre, u?.apellidos].filter(Boolean).join(' ');
  });

  /** Iniciales para el avatar: "Lucía Martín Ruiz" -> "LM" (como en el menú lateral). */
  protected readonly iniciales = computed(() =>
    this.nombreCompleto()
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join('')
      .toUpperCase(),
  );

  constructor() {
    this.perfil.obtener().subscribe({
      next: (usuario) => this.usuario.set(usuario),
      error: (err: unknown) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }
}
