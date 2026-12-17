import { Dialog } from '@angular/cdk/dialog';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ConfirmarBorradoData, ConfirmarBorradoDialog } from './confirmar-borrado-dialog';

/**
 * Abre el diálogo de confirmación de borrado y avisa de lo que eligió el usuario.
 *
 * Uso en un listado (ejemplo A5, borrar un test):
 *
 *   private readonly confirmar = inject(ConfirmarBorrado);
 *
 *   borrar(test: TestResumenResponse) {
 *     this.confirmar
 *       .abrir({
 *         titulo: `¿Eliminar el test «${test.nombre}»?`,
 *         mensaje: 'Las preguntas seguirán en el banco. Esta acción no se puede deshacer.',
 *       })
 *       .pipe(
 *         filter(Boolean),                                   // si cancela, aquí se para
 *         switchMap(() => this.testService.borrar(test.id)), // si confirma, llama a la API
 *       )
 *       .subscribe({ next: () => this.cargar(), error: ... });
 *   }
 *
 * Para algo grave, se puede obligar a escribir una palabra antes de confirmar (U10, baja):
 *
 *   this.confirmar.abrir({ titulo: '¿Eliminar tu cuenta?', mensaje: '...', palabraConfirmacion: 'ELIMINAR' })
 */
@Injectable({ providedIn: 'root' })
export class ConfirmarBorrado {
  private readonly dialog = inject(Dialog);

  /** Emite UNA vez: true si confirma, false si cancela, pulsa Esc o hace clic fuera. */
  abrir(data: ConfirmarBorradoData): Observable<boolean> {
    const ref = this.dialog.open<boolean, ConfirmarBorradoData, ConfirmarBorradoDialog>(
      ConfirmarBorradoDialog,
      {
        data,
        width: '440px',
        maxWidth: 'calc(100vw - 32px)',
        role: 'alertdialog',
        ariaLabelledBy: 'confirmar-borrado-titulo',
        ariaDescribedBy: 'confirmar-borrado-mensaje',
        autoFocus: 'first-tabbable', // el foco va a "Cancelar"
      },
    );
    // `closed` da undefined si se cierra sin pulsar un botón (Esc o clic fuera): eso es "no".
    return ref.closed.pipe(map((resultado) => resultado === true));
  }
}
