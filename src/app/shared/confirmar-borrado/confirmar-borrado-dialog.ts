import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { LucideTrash } from '@lucide/angular';

/** Lo que se le pasa al diálogo: cambia en cada pantalla (U7, U10, A5, A9, A11, A13, A17). */
export interface ConfirmarBorradoData {
  /** Ej.: '¿Eliminar el test «Simulacro Auxiliar Adm.»?' */
  titulo: string;
  /** Ej.: 'Las preguntas seguirán en el banco. Esta acción no se puede deshacer.' */
  mensaje: string;
  /** Texto del botón rojo. Por defecto 'Sí, eliminar'. */
  textoConfirmar?: string;
  /** false = confirmación normal: sin papelera y con botón verde. Por defecto true. */
  peligro?: boolean;
  /**
   * Si viene, el usuario tiene que escribirla (respetando mayúsculas) para poder confirmar.
   * Para acciones graves, p. ej. 'ELIMINAR' en la baja de la cuenta (U10).
   */
  palabraConfirmacion?: string;
}

/**
 * Contenido del diálogo (Figma: "Modal / Confirmar borrado").
 * NO se usa directamente en un HTML: se abre con el servicio ConfirmarBorrado.
 * Se cierra con true (confirmar) o false (cancelar). Esc o clic fuera cierran con undefined,
 * y el servicio lo convierte en false.
 */
@Component({
  selector: 'app-confirmar-borrado-dialog',
  imports: [LucideTrash],
  templateUrl: './confirmar-borrado-dialog.html',
  styleUrl: './confirmar-borrado-dialog.scss',
})
export class ConfirmarBorradoDialog {
  /** Datos que pasó quien abrió el diálogo (DIALOG_DATA los inyecta el CDK). */
  readonly data = inject<ConfirmarBorradoData>(DIALOG_DATA);
  private readonly dialogRef = inject<DialogRef<boolean>>(DialogRef);

  /** Lo que lleva escrito en el campo de la palabra (si la hay). */
  protected readonly escrito = signal('');

  /** Sin palabra se puede confirmar siempre; con ella, solo si coincide. */
  protected readonly puedeConfirmar = computed(
    () => !this.data.palabraConfirmacion || this.escrito().trim() === this.data.palabraConfirmacion,
  );

  cerrar(confirmado: boolean): void {
    this.dialogRef.close(confirmado);
  }
}
