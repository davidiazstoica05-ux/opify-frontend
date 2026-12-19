import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideEye, LucideEyeOff } from '@lucide/angular';
import { AuthService } from '../../core/auth/auth-service';
import { Avisos } from '../../core/errores/avisos';
import { aplicarErroresDeCampo, mensajeDeError } from '../../core/errores/problem-details';
import { ErrorCampo } from '../../shared/error-campo/error-campo';

/** El campo "repetir contraseña" debe valer lo mismo que `password`, su hermano en el formulario. */
function coincideConPassword(control: AbstractControl): ValidationErrors | null {
  const password = control.parent?.get('password')?.value;
  return control.value && control.value !== password ? { contrasenas: true } : null;
}

/** Pantalla "Crear cuenta" (Figma: "Registro"). Las reglas son las de RegisterRequest del back. */
@Component({
  selector: 'app-registro',
  imports: [ReactiveFormsModule, RouterLink, ErrorCampo, LucideEye, LucideEyeOff],
  templateUrl: './registro.html',
  // El orden importa: registro.scss retoca los estilos comunes.
  styleUrls: ['../acceso-formulario.scss', './registro.scss'],
})
export class Registro {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly avisos = inject(Avisos);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(60)]],
    apellidos: ['', [Validators.required, Validators.maxLength(100)]],
    username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(30)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(64)]],
    verifyPassword: ['', [Validators.required, coincideConPassword]],
    // Solo del front: no se envía al back.
    aceptaCondiciones: [false, Validators.requiredTrue],
  });

  protected readonly verPassword = signal(false);
  protected readonly verVerifyPassword = signal(false);
  protected readonly enviando = signal(false);
  /** Error que no es de un campo (p. ej. 409: username o email repetidos). */
  protected readonly errorFormulario = signal('');

  constructor() {
    // Si cambia la contraseña hay que volver a comprobar que la repetida coincide.
    this.form.controls.password.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.form.controls.verifyPassword.updateValueAndValidity());
  }

  protected crearCuenta(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.enviando()) {
      return;
    }
    this.enviando.set(true);
    this.errorFormulario.set('');

    const { aceptaCondiciones, ...datos } = this.form.getRawValue();

    this.auth.registro({ ...datos, apellidos: datos.apellidos.trim() }).subscribe({
      next: () => this.router.navigateByUrl(this.auth.rutaInicio()),
      error: (err: unknown) => {
        this.enviando.set(false);
        if (err instanceof HttpErrorResponse && err.status === 409) {
          this.errorFormulario.set(mensajeDeError(err));
        } else if (!aplicarErroresDeCampo(this.form, err)) {
          this.avisos.mostrar(mensajeDeError(err), 'error');
        }
      },
    });
  }
}
