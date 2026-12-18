import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { LucideEye, LucideEyeOff } from '@lucide/angular';
import { filter, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth/auth-service';
import { Avisos } from '../../core/errores/avisos';
import { aplicarErroresDeCampo, mensajeDeError } from '../../core/errores/problem-details';
import { UsuarioResponse } from '../../core/models';
import { Perfil } from '../../core/services/perfil';
import { ConfirmarBorrado } from '../../shared/confirmar-borrado/confirmar-borrado';
import { ErrorCampo } from '../../shared/error-campo/error-campo';

/** "Repetir nueva contraseña" debe valer lo mismo que `newPassword`, su hermano en el formulario. */
function coincideConNueva(control: AbstractControl): ValidationErrors | null {
  const nueva = control.parent?.get('newPassword')?.value;
  return control.value && control.value !== nueva ? { contrasenas: true } : null;
}

/**
 * Pantalla "Mi perfil" (Figma: U9 y U10). La usan los dos roles: /app/perfil y /admin/perfil.
 * El rol sale de la sesión (AuthService): roleGuard ya asegura que coincide con el de la ruta.
 */
@Component({
  selector: 'app-mi-perfil',
  imports: [DatePipe, ReactiveFormsModule, ErrorCampo, LucideEye, LucideEyeOff],
  templateUrl: './mi-perfil.html',
  styleUrl: './mi-perfil.scss',
})
export class MiPerfil {
  private readonly auth = inject(AuthService);
  private readonly perfil = inject(Perfil);
  private readonly avisos = inject(Avisos);
  private readonly confirmar = inject(ConfirmarBorrado);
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
    apellidos: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
  });
  protected readonly guardandoDatos = signal(false);

  /** Cambiar contraseña (ChangePasswordRequest). Mismas reglas que el registro. */
  protected readonly passwordForm = this.fb.group({
    oldPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(64)]],
    verifyNewPassword: ['', [Validators.required, coincideConNueva]],
  });
  protected readonly guardandoPassword = signal(false);
  /** Error del back que no es de un campo (p. ej. "La contraseña actual no es correcta"). */
  protected readonly errorPassword = signal('');
  // Botón del ojo de cada campo de contraseña.
  protected readonly verOld = signal(false);
  protected readonly verNew = signal(false);
  protected readonly verVerify = signal(false);

  constructor() {
    this.perfil.obtener().subscribe({
      next: (usuario) => this.mostrarUsuario(usuario),
      error: (err: unknown) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });

    // Si cambia la nueva contraseña hay que volver a comprobar que la repetida coincide.
    this.passwordForm.controls.newPassword.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.passwordForm.controls.verifyNewPassword.updateValueAndValidity());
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
      .editar({
        nombre: nombre.trim(),
        apellidos: apellidos.trim(),
        email: email.trim(),
      })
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

  /** "Actualizar contraseña": PUT /auth/password. La sesión sigue abierta (el JWT no depende de ella). */
  protected cambiarPassword(): void {
    this.passwordForm.markAllAsTouched();
    if (this.passwordForm.invalid || this.guardandoPassword()) {
      return;
    }
    this.guardandoPassword.set(true);
    this.errorPassword.set('');

    this.perfil.cambiarPassword(this.passwordForm.getRawValue()).subscribe({
      next: () => {
        this.guardandoPassword.set(false);
        this.passwordForm.reset();
        this.verOld.set(false);
        this.verNew.set(false);
        this.verVerify.set(false);
        this.avisos.mostrar('Contraseña actualizada', 'exito');
      },
      error: (err: unknown) => {
        this.guardandoPassword.set(false);
        if (aplicarErroresDeCampo(this.passwordForm, err)) {
          return;
        }
        if (err instanceof HttpErrorResponse && err.status === 400) {
          // El back no dice qué campo falla: lo enseñamos encima del botón.
          this.errorPassword.set(mensajeDeError(err));
        } else {
          this.avisos.mostrar(mensajeDeError(err), 'error');
        }
      },
    });
  }

  /** U10: pide confirmación (escribiendo ELIMINAR), da de baja y cierra la sesión. Solo USER. */
  protected eliminarCuenta(): void {
    this.confirmar
      .abrir({
        titulo: '¿Eliminar tu cuenta?',
        mensaje:
          'No podrás volver a entrar, y tu nombre de usuario y tu email no se podrán usar ' +
          'para crear otra cuenta. Esta acción no se puede deshacer.',
        textoConfirmar: 'Sí, eliminar',
        palabraConfirmacion: 'ELIMINAR',
      })
      .pipe(
        filter(Boolean), // si cancela, aquí se para
        switchMap(() => this.perfil.darseDeBaja()),
      )
      .subscribe({
        next: () => {
          // El token ya no vale (el back desactiva la cuenta): borramos la sesión y vamos a /login.
          this.auth.logout();
          this.avisos.mostrar('Tu cuenta se ha eliminado', 'info');
        },
        error: (err: unknown) => this.avisos.mostrar(mensajeDeError(err), 'error'),
      });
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
