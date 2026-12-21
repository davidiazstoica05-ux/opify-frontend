import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideEye, LucideEyeOff } from '@lucide/angular';
import { AuthService } from '../../core/auth/auth-service';
import { Avisos } from '../../core/errores/avisos';
import { aplicarErroresDeCampo, mensajeDeError } from '../../core/errores/problem-details';
import { ErrorCampo } from '../../shared/error-campo/error-campo';

/** Pantalla "Iniciar sesión" (Figma: "Login"). */
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, ErrorCampo, LucideEye, LucideEyeOff],
  templateUrl: './login.html',
  styleUrl: '../acceso-formulario.scss',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly avisos = inject(Avisos);

  /** Query param ?returnUrl=... que pone authGuard (llega por withComponentInputBinding). */
  readonly returnUrl = input<string>();

  protected readonly form = inject(FormBuilder).nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });

  protected readonly verContrasena = signal(false);
  protected readonly enviando = signal(false);
  /** Mensaje de "credenciales incorrectas" que devuelve el back. */
  protected readonly errorFormulario = signal('');

  protected entrar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.enviando()) {
      return;
    }
    this.enviando.set(true);
    this.errorFormulario.set('');

    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => this.router.navigateByUrl(this.returnUrl() || this.auth.rutaInicio()),
      error: (err: unknown) => {
        this.enviando.set(false);
        if (err instanceof HttpErrorResponse && err.status === 401) {
          this.errorFormulario.set(mensajeDeError(err));
        } else if (!aplicarErroresDeCampo(this.form, err)) {
          this.avisos.mostrar(mensajeDeError(err), 'error');
        }
      },
    });
  }
}
