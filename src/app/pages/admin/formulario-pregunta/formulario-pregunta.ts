import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucidePlus, LucideSave, LucideX } from '@lucide/angular';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { EtiquetaResponse, TemaResponse } from '../../../core/models';
import { Etiquetas } from '../../../core/services/etiquetas';
import { Preguntas } from '../../../core/services/preguntas';
import { Temas } from '../../../core/services/temas';
import { ErrorCampo } from '../../../shared/error-campo/error-campo';

/** A8: crear (/admin/preguntas/nueva) y editar (/admin/preguntas/:id/editar) una pregunta. */
@Component({
  selector: 'app-formulario-pregunta',
  imports: [ReactiveFormsModule, RouterLink, ErrorCampo, LucidePlus, LucideSave, LucideX],
  templateUrl: './formulario-pregunta.html',
  styleUrl: './formulario-pregunta.scss',
})
export class FormularioPregunta implements OnInit {
  private readonly preguntas = inject(Preguntas);
  private readonly temasApi = inject(Temas);
  private readonly etiquetasApi = inject(Etiquetas);
  private readonly avisos = inject(Avisos);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;

  /** Solo tiene valor al editar (/preguntas/5/editar). Al crear está vacío. */
  readonly id = input<string>();

  readonly temas = signal<TemaResponse[]>([]);
  readonly etiquetas = signal<EtiquetaResponse[]>([]);

  readonly form = this.fb.group({
    tema: ['', Validators.required],
    etiquetaIds: this.fb.control<number[]>([]),
    enunciado: ['', Validators.required],
    explicacion: [''],
    opciones: this.fb.array([this.nuevaOpcion(), this.nuevaOpcion()]),
  });

  ngOnInit(): void {
    this.temasApi.listar().subscribe({
      next: (temas) => this.temas.set(temas),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
    this.etiquetasApi.listar().subscribe({
      next: (etiquetas) => this.etiquetas.set(etiquetas),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
    if (this.id()) {
      this.cargarPregunta();
    }
  }

  /** Crea una opción: su texto y si es correcta. */
  nuevaOpcion(texto = '', correcta = false) {
    return this.fb.group({
      texto: [texto, Validators.required],
      correcta: [correcta],
    });
  }

  anadirOpcion(): void {
    this.form.controls.opciones.push(this.nuevaOpcion());
  }

  alternarEtiqueta(id: number, marcada: boolean): void {
    const otras = this.form.controls.etiquetaIds.value.filter((e) => e !== id);
    this.form.controls.etiquetaIds.setValue(marcada ? [...otras, id] : otras);
  }

  quitarOpcion(posicion: number): void {
    this.form.controls.opciones.removeAt(posicion);
  }

  cargarPregunta(): void {
    this.preguntas.obtener(Number(this.id())).subscribe({
      next: (pregunta) => {
        this.form.controls.tema.setValue(pregunta.tema.codigo);
        this.form.controls.etiquetaIds.setValue(pregunta.etiquetas.map((e) => e.id));
        this.form.controls.enunciado.setValue(pregunta.enunciado);
        this.form.controls.explicacion.setValue(pregunta.explicacion ?? '');
        // Quitamos las opciones vacías y ponemos las de la pregunta
        this.form.controls.opciones.clear();
        for (const opcion of pregunta.opciones) {
          this.form.controls.opciones.push(this.nuevaOpcion(opcion.texto, opcion.correcta));
        }
      },
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const datos = this.form.getRawValue();

    if (this.id()) {
      this.preguntas.editar(Number(this.id()), datos).subscribe({
        next: (pregunta) => this.terminar(pregunta.id),
        error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
      });
    } else {
      this.preguntas.crear(datos).subscribe({
        next: (pregunta) => this.terminar(pregunta.id),
        error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
      });
    }
  }

  /** Al guardar bien: aviso verde y vamos al detalle de la pregunta. */
  terminar(id: number): void {
    this.avisos.mostrar('Pregunta guardada', 'exito');
    this.router.navigate(['/admin/preguntas', id]);
  }
}
