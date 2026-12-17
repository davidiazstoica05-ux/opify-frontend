import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth/auth-service';
import { Avisos } from '../../core/errores/avisos';
import { aplicarErroresDeCampo, mensajeDeError } from '../../core/errores/problem-details';
import { UsuarioResponse } from '../../core/models';
import { Perfil } from '../../core/services/perfil';
import { ErrorCampo } from '../../shared/error-campo/error-campo';

/**
 * Pantalla "Mi perfil" (Figma: U9 y U10). La usan los dos roles: /app/perfil y /admin/perfil.
 * El rol sale de la sesión (AuthService): roleGuard ya asegura que coincide con el de la ruta.
 */
@Component({
  selector: 'app-mi-perfil',
  imports: [DatePipe, ReactiveFormsModule, ErrorCampo],
  templateUrl: './mi-perfil.html',
  styleUrl: './mi-perfil.scss',
})
export class MiPerfil {
  private readonly auth = inject(AuthService);
  private readonly perfil = inject(Perfil);
  private readonly avisos = inject(Avisos);
  private readonly fb = inject(FormBuilder).nonNullable;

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

  /** Datos personales (UpdatePerfilRequest). El username no va aquí: el back no lo cambia. */
  protected readonly datosForm = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(60)]],
    apellidos: ['', Validators.maxLength(100)],
    email: ['', [Validators.required, Validators.email]],
  });
  protected readonly guardandoDatos = signal(false);

  constructor() {
    this.perfil.obtener().subscribe({
      next: (usuario) => this.mostrarUsuario(usuario),
      error: (err: unknown) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  /** "Guardar cambios": PUT /auth/me y, si va bien, refresca la sesión (menú lateral). */
  protected guardarDatos(): void {
    this.datosForm.markAllAsTouched();
    if (this.datosForm.invalid || this.guardandoDatos()) {
      return;
    }
    this.guardandoDatos.set(true);
    const { nombre, apellidos, email } = this.datosForm.getRawValue();

    this.perfil
      .editar({ nombre: nombre.trim(), apellidos: apellidos.trim() || undefined, email: email.trim() })
      .subscribe({
        next: (usuario) => {
          this.guardandoDatos.set(false);
          this.mostrarUsuario(usuario);
          this.auth.actualizarUsuario(usuario);
          this.avisos.mostrar('Datos guardados', 'exito');
        },
        error: (err: unknown) => {
          this.guardandoDatos.set(false);
          if (err instanceof HttpErrorResponse && err.status === 409) {
            // El único conflicto posible es el email: lo pintamos debajo de su campo.
            const email = this.datosForm.controls.email;
            email.setErrors({ servidor: mensajeDeError(err) });
            email.markAsTouched();
          } else if (!aplicarErroresDeCampo(this.datosForm, err)) {
            this.avisos.mostrar(mensajeDeError(err), 'error');
          }
        },
      });
  }

  /** "Descartar": vuelve a los últimos datos guardados. */
  protected descartarDatos(): void {
    const usuario = this.usuario();
    if (usuario) {
      this.mostrarUsuario(usuario);
    }
  }

  /** Pinta el usuario y deja el formulario "sin tocar" con sus datos. */
  private mostrarUsuario(usuario: UsuarioResponse): void {
    this.usuario.set(usuario);
    this.datosForm.reset({
      nombre: usuario.nombre,
      apellidos: usuario.apellidos ?? '',
      email: usuario.email,
    });
  }
}
