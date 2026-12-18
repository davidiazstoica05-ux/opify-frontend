import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucidePencil, LucideSave, LucideX } from '@lucide/angular';
import { Avisos } from '../../../core/errores/avisos';
import { EtiquetaResponse } from '../../../core/models';
import { Etiquetas } from '../../../core/services/etiquetas';
import { ErrorCampo } from '../../../shared/error-campo/error-campo';
import { errorAlGuardar } from './error-al-guardar';
import { SelectorColor } from './selector-color';

/** Modal de edición de una etiqueta. Se cierra con true si se ha guardado. */
@Component({
  selector: 'app-editar-etiqueta-dialog',
  imports: [ReactiveFormsModule, ErrorCampo, SelectorColor, LucidePencil, LucideSave, LucideX],
  templateUrl: './editar-etiqueta-dialog.html',
  styleUrl: './editar-etiqueta-dialog.scss',
})
export class EditarEtiquetaDialog {
  private readonly api = inject(Etiquetas);
  private readonly avisos = inject(Avisos);
  private readonly etiqueta = inject<EtiquetaResponse>(DIALOG_DATA);
  private readonly dialogRef = inject<DialogRef<boolean>>(DialogRef);

  readonly form = inject(FormBuilder).nonNullable.group({
    nombre: [this.etiqueta.nombre, [Validators.required, Validators.maxLength(40)]],
    color: [this.etiqueta.color, Validators.required],
  });

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.api.editar(this.etiqueta.id, this.form.getRawValue()).subscribe({
      next: () => {
        this.avisos.mostrar('Etiqueta guardada', 'exito');
        this.dialogRef.close(true);
      },
      error: (err) => errorAlGuardar(err, this.form, this.avisos),
    });
  }

  cerrar(): void {
    this.dialogRef.close();
  }
}
