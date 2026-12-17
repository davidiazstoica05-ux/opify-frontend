import { Component, computed, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, ValidationErrors } from '@angular/forms';
import { map, startWith, switchMap } from 'rxjs';

/**
 * Muestra debajo de un campo el mensaje de error de sus validadores o del back.
 *
 *   <div class="campo">
 *     <label for="email">Email</label>
 *     <input id="email" formControlName="email" />
 *     <app-error-campo [control]="form.controls.email" />
 *   </div>
 *
 * Solo enseña errores cuando el campo ya se ha tocado (para no llenar de rojo un
 * formulario recién abierto). Antes de enviar, llamad a form.markAllAsTouched().
 * El error `servidor` lo pone aplicarErroresDeCampo() con el mensaje del back.
 */
@Component({
  selector: 'app-error-campo',
  templateUrl: './error-campo.html',
  styleUrl: './error-campo.scss',
})
export class ErrorCampo {
  readonly control = input.required<AbstractControl>();

  /**
   * Los controles de Reactive Forms no son señales: avisan de sus cambios con el
   * observable `events` (valor, validez, tocado...). Aquí lo convertimos en señal para
   * que `mensajes` se recalcule y la pantalla se actualice.
   */
  private readonly ultimoEvento = toSignal(
    toObservable(this.control).pipe(
      switchMap((control) => control.events.pipe(startWith(null))),
      map(() => ({})), // un objeto nuevo en cada evento, para que la señal siempre "cambie"
    ),
  );

  readonly mensajes = computed(() => {
    this.ultimoEvento(); // dependencia: recalcula en cada evento del control
    const control = this.control();
    if (!control.errors || !control.touched) {
      return [];
    }
    return Object.entries(control.errors).map(([clave, valor]) => textoDeError(clave, valor));
  });
}

/** Traduce cada error de validación a un texto en español. */
function textoDeError(clave: string, valor: ValidationErrors[string]): string {
  switch (clave) {
    case 'servidor':
      return String(valor);
    case 'required':
      return 'Este campo es obligatorio.';
    case 'email':
      return 'Introduce un email válido.';
    case 'minlength':
      return `Mínimo ${valor.requiredLength} caracteres.`;
    case 'maxlength':
      return `Máximo ${valor.requiredLength} caracteres.`;
    case 'min':
      return `El valor mínimo es ${valor.min}.`;
    case 'max':
      return `El valor máximo es ${valor.max}.`;
    case 'pattern':
      return 'El formato no es válido.';
    case 'contrasenas':
      return 'Las contraseñas no coinciden.';
    default:
      return 'El valor no es válido.';
  }
}
