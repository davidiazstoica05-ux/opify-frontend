import { HttpErrorResponse } from '@angular/common/http';
import { FormGroup } from '@angular/forms';
import { Avisos } from '../../../core/errores/avisos';
import { aplicarErroresDeCampo, mensajeDeError } from '../../../core/errores/problem-details';

/** Errores al crear o editar una etiqueta. */
export function errorAlGuardar(err: unknown, form: FormGroup, avisos: Avisos): void {
  // El único 409 al guardar es el nombre repetido: se muestra debajo del campo
  if (err instanceof HttpErrorResponse && err.status === 409) {
    form.controls['nombre'].setErrors({ servidor: mensajeDeError(err) });
    form.controls['nombre'].markAsTouched();
  } else if (!aplicarErroresDeCampo(form, err)) {
    avisos.mostrar(mensajeDeError(err), 'error');
  }
}
