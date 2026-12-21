import { Component, ElementRef, OnInit, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucidePencil, LucidePlus, LucideSearch, LucideTrash2, LucideX } from '@lucide/angular';
import { filter, switchMap } from 'rxjs';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { ColorEtiqueta, EtiquetaResponse } from '../../../core/models';
import { Etiquetas } from '../../../core/services/etiquetas';
import { ConfirmarBorrado } from '../../../shared/confirmar-borrado/confirmar-borrado';
import { ErrorCampo } from '../../../shared/error-campo/error-campo';
import { errorAlGuardar } from './error-al-guardar';

/** A10: listado de etiquetas con panel lateral para crear y editar, y A11, el borrado. */
@Component({
  selector: 'app-etiquetas',
  imports: [
    ReactiveFormsModule,
    ErrorCampo,
    LucidePencil,
    LucidePlus,
    LucideSearch,
    LucideTrash2,
    LucideX,
  ],
  templateUrl: './etiquetas.html',
  styleUrl: './etiquetas.scss',
})
export class EtiquetasAdmin implements OnInit {
  private readonly api = inject(Etiquetas);
  private readonly avisos = inject(Avisos);
  private readonly confirmar = inject(ConfirmarBorrado);

  readonly colores: ColorEtiqueta[] = ['VERDE', 'NARANJA', 'ROJO', 'TURQUESA', 'AZUL', 'GRIS'];
  /** Nombres que usa el Figma (AZUL es el verde corporativo y TURQUESA el azul). */
  readonly nombreColor: Record<ColorEtiqueta, string> = {
    VERDE: 'Verde',
    NARANJA: 'Ámbar',
    ROJO: 'Rojo',
    TURQUESA: 'Azul',
    AZUL: 'Corporativo',
    GRIS: 'Gris',
  };

  readonly etiquetas = signal<EtiquetaResponse[]>([]);
  readonly busqueda = signal('');
  /** El back devuelve todas las etiquetas, así que se buscan aquí. */
  readonly visibles = computed(() => {
    const texto = this.busqueda().trim().toLowerCase();
    return this.etiquetas().filter((e) => e.nombre.toLowerCase().includes(texto));
  });

  /** Panel lateral: cerrado (null), creando o editando una etiqueta. */
  readonly panel = signal<EtiquetaResponse | 'nueva' | null>(null);
  private readonly campoNombre = viewChild<ElementRef<HTMLInputElement>>('campoNombre');

  // maxLength 40: el mismo límite que el @Size del EtiquetaRequest del back
  readonly form = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(40)]],
    color: ['AZUL' as ColorEtiqueta, Validators.required],
  });

  constructor() {
    // Al abrirse el panel, el cursor va al nombre.
    effect(() => this.campoNombre()?.nativeElement.focus());
  }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.api.listar().subscribe({
      next: (lista) => this.etiquetas.set(lista),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  nueva(): void {
    this.form.reset();
    this.panel.set('nueva');
  }

  editar(etiqueta: EtiquetaResponse): void {
    this.form.reset({ nombre: etiqueta.nombre, color: etiqueta.color });
    this.panel.set(etiqueta);
  }

  cerrar(): void {
    this.panel.set(null);
  }

  guardar(): void {
    const abierto = this.panel();
    if (!abierto || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const datos = this.form.getRawValue();
    const peticion =
      abierto === 'nueva' ? this.api.crear(datos) : this.api.editar(abierto.id, datos);
    peticion.subscribe({
      next: () => {
        this.avisos.mostrar('Etiqueta guardada', 'exito');
        this.cerrar();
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
          const abierto = this.panel();
          if (abierto && abierto !== 'nueva' && abierto.id === etiqueta.id) {
            this.cerrar();
          }
          this.cargar();
        },
        // 409 si está en uso: el back manda el motivo
        error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
      });
  }
}
