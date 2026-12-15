import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl } from '@angular/forms';
import { ProblemDetail } from '../models';

/**
 * Utilidades para los errores de la API, que llegan SIEMPRE como Problem Details:
 *   { type, title, status, detail, instance?, errores?: [{ campo, mensaje }] }
 * (ver docs/API.md del back y core/models/common.ts).
 *
 * Patrón en un formulario:
 *
 *   guardar() {
 *     this.api.crear(this.form.getRawValue()).subscribe({
 *       next: () => this.avisos.mostrar('Guardado', 'exito'),
 *       error: (err) => {
 *         // 400 de validación -> mensaje debajo de cada campo
 *         if (!aplicarErroresDeCampo(this.form, err)) {
 *           // cualquier otro error -> aviso arriba a la derecha
 *           this.avisos.mostrar(mensajeDeError(err), 'error');
 *         }
 *       },
 *     });
 *   }
 */

/** true si `valor` tiene la forma de un Problem Details de nuestra API. */
export function esProblemDetail(valor: unknown): valor is ProblemDetail {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    typeof (valor as ProblemDetail).status === 'number' &&
    typeof (valor as ProblemDetail).title === 'string'
  );
}

/** Texto para enseñar al usuario a partir de cualquier error de HttpClient. */
export function mensajeDeError(err: unknown): string {
  if (!(err instanceof HttpErrorResponse)) {
    return 'Ha ocurrido un error inesperado.';
  }
  // status 0: la petición ni llegó (API apagada, sin red o bloqueada por CORS).
  if (err.status === 0) {
    return 'No se puede conectar con el servidor. Comprueba que la API está arrancada.';
  }
  if (esProblemDetail(err.error)) {
    return err.error.detail || err.error.title;
  }
  return `Error ${err.status}: ${err.statusText || 'error inesperado'}.`;
}

/**
 * Si `err` es un 400 con `errores` por campo, pone cada mensaje en su control del formulario
 * como error `servidor` (lo pinta <app-error-campo>) y devuelve true.
 * Si no es ese caso, o ningún `campo` coincide con un control, devuelve false
 * para que quien llama muestre un aviso general.
 *
 * El nombre del campo del back debe coincidir con el formControlName ("email", "nombre"...).
 * El error `servidor` desaparece solo en cuanto el usuario cambia el valor del campo.
 */
export function aplicarErroresDeCampo(form: AbstractControl, err: unknown): boolean {
  if (!(err instanceof HttpErrorResponse) || err.status !== 400 || !esProblemDetail(err.error)) {
    return false;
  }
  let alguno = false;
  for (const { campo, mensaje } of err.error.errores ?? []) {
    const control = form.get(campo);
    if (control) {
      control.setErrors({ ...control.errors, servidor: mensaje });
      control.markAsTouched();
      alguno = true;
    }
  }
  return alguno;
}
