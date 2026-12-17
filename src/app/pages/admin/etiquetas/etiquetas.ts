import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { filter, switchMap } from 'rxjs';
import { Avisos } from '../../../core/errores/avisos';
import { aplicarErroresDeCampo, mensajeDeError } from '../../../core/errores/problem-details';
import { ColorEtiqueta, EtiquetaResponse } from '../../../core/models';
import { Etiquetas } from '../../../core/services/etiquetas';
import { ConfirmarBorrado } from '../../../shared/confirmar-borrado/confirmar-borrado';
import { ErrorCampo } from '../../../shared/error-campo/error-campo';

/** A10: listado y formulario de etiquetas (crear y editar en la misma pantalla) y A11, el borrado. */
@Component({
  selector: 'app-etiquetas',
  imports: [ReactiveFormsModule, ErrorCampo],
  templateUrl: './etiquetas.html',
  styleUrl: './etiquetas.scss',
})
export class EtiquetasAdmin implements OnInit {
  private readonly api = inject(Etiquetas);
  private readonly avisos = inject(Avisos);
  private readonly confirmar = inject(ConfirmarBorrado);

  readonly colores: ColorEtiqueta[] = ['VERDE', 'AZUL', 'TURQUESA', 'GRIS', 'NARANJA', 'ROJO'];
  readonly etiquetas = signal<EtiquetaResponse[]>([]);
  /** La que se está editando; null = el formulario crea una nueva. */
  readonly editando = signal<EtiquetaResponse | null>(null);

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
    this.editando.set(etiqueta);
    this.form.setValue({ nombre: etiqueta.nombre, color: etiqueta.color });
  }

  cancelar(): void {
    this.editando.set(null);
    this.form.reset();
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const actual = this.editando();
    const datos = this.form.getRawValue();
    const peticion = actual ? this.api.editar(actual.id, datos) : this.api.crear(datos);
    peticion.subscribe({
      next: () => {
        this.avisos.mostrar('Etiqueta guardada', 'exito');
        this.cancelar();
        this.cargar();
      },
      error: (err) => {
        // El único 409 al guardar es el nombre repetido: se muestra debajo del campo
        if (err instanceof HttpErrorResponse && err.status === 409) {
          this.form.controls.nombre.setErrors({ servidor: mensajeDeError(err) });
        } else if (!aplicarErroresDeCampo(this.form, err)) {
          this.avisos.mostrar(mensajeDeError(err), 'error');
        }
      },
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
          if (this.editando()?.id === etiqueta.id) {
            this.cancelar();
          }
          this.cargar();
        },
        // 409 si está en uso: el back manda el motivo
        error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
      });
  }
}
