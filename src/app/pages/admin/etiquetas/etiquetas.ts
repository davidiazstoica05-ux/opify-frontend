import { Dialog } from '@angular/cdk/dialog';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucidePencil, LucidePlus, LucideTrash2 } from '@lucide/angular';
import { filter, switchMap } from 'rxjs';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { ColorEtiqueta, EtiquetaResponse } from '../../../core/models';
import { Etiquetas } from '../../../core/services/etiquetas';
import { ConfirmarBorrado } from '../../../shared/confirmar-borrado/confirmar-borrado';
import { ErrorCampo } from '../../../shared/error-campo/error-campo';
import { EditarEtiquetaDialog } from './editar-etiqueta-dialog';
import { errorAlGuardar } from './error-al-guardar';
import { SelectorColor } from './selector-color';

/** A10: listado y alta de etiquetas (se editan en un modal) y A11, el borrado. */
@Component({
  selector: 'app-etiquetas',
  imports: [ReactiveFormsModule, ErrorCampo, SelectorColor, LucidePencil, LucidePlus, LucideTrash2],
  templateUrl: './etiquetas.html',
  styleUrl: './etiquetas.scss',
})
export class EtiquetasAdmin implements OnInit {
  private readonly api = inject(Etiquetas);
  private readonly avisos = inject(Avisos);
  private readonly confirmar = inject(ConfirmarBorrado);
  private readonly dialog = inject(Dialog);

  readonly etiquetas = signal<EtiquetaResponse[]>([]);

  // maxLength 40: el mismo límite que el @Size del EtiquetaRequest del back
  readonly form = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(40)]],
    color: ['AZUL' as ColorEtiqueta, Validators.required],
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.api.listar().subscribe({
      next: (lista) => this.etiquetas.set(lista),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  editar(etiqueta: EtiquetaResponse): void {
    this.dialog
      .open<boolean, EtiquetaResponse, EditarEtiquetaDialog>(EditarEtiquetaDialog, {
        data: etiqueta,
        width: '440px',
        maxWidth: 'calc(100vw - 32px)',
        ariaLabelledBy: 'editar-etiqueta-titulo',
        autoFocus: '#editar-nombre',
      })
      .closed.pipe(filter(Boolean))
      .subscribe(() => this.cargar());
  }

  crear(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.api.crear(this.form.getRawValue()).subscribe({
      next: () => {
        this.avisos.mostrar('Etiqueta guardada', 'exito');
        this.form.reset();
        this.cargar();
      },
      error: (err) => errorAlGuardar(err, this.form, this.avisos),
    });
  }

  borrar(etiqueta: EtiquetaResponse): void {
    this.confirmar
      .abrir({
        titulo: `¿Eliminar la etiqueta «${etiqueta.nombre}»?`,
        mensaje:
          'Solo se puede borrar si no está en ningún test. Esta acción no se puede deshacer.',
      })
      .pipe(
        filter(Boolean),
        switchMap(() => this.api.borrar(etiqueta.id)),
      )
      .subscribe({
        next: () => {
          this.avisos.mostrar('Etiqueta eliminada', 'exito');
          this.cargar();
        },
        // 409 si está en uso: el back manda el motivo
        error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
      });
  }
}
