import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  LucideArrowDown,
  LucideArrowUp,
  LucideCheck,
  LucidePlus,
  LucideSave,
  LucideSearch,
  LucideX,
} from '@lucide/angular';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import {
  EtiquetaResponse,
  PageResponse,
  PenalizacionFallo,
  PreguntaResponse,
  TestRequest,
} from '../../../core/models';
import { Preguntas } from '../../../core/services/preguntas';
import { Tests } from '../../../core/services/tests';
import { ErrorCampo } from '../../../shared/error-campo/error-campo';
import { Paginador } from '../../../shared/paginador/paginador';

/** Opciones del desplegable de penalización. */
const PENALIZACIONES: { valor: PenalizacionFallo; texto: string }[] = [
  { valor: 'NINGUNA', texto: 'Sin penalización' },
  { valor: 'UN_CUARTO', texto: 'Cada fallo resta 1/4' },
  { valor: 'UN_TERCIO', texto: 'Cada fallo resta 1/3' },
  { valor: 'MEDIA', texto: 'Cada fallo resta 1/2' },
];

/** A4: crear (/admin/tests/nuevo) y editar (/admin/tests/:id/editar) un test. */
@Component({
  selector: 'app-formulario-test',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ErrorCampo,
    Paginador,
    LucideArrowDown,
    LucideArrowUp,
    LucideCheck,
    LucidePlus,
    LucideSave,
    LucideSearch,
    LucideX,
  ],
  templateUrl: './formulario-test.html',
  styleUrl: './formulario-test.scss',
})
export class FormularioTest implements OnInit {
  private readonly tests = inject(Tests);
  private readonly preguntas = inject(Preguntas);
  private readonly avisos = inject(Avisos);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;

  /** Solo tiene valor al editar (/tests/5/editar). Al crear está vacío. */
  readonly id = input<string>();

  readonly penalizaciones = PENALIZACIONES;

  readonly form = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(120)]],
    descripcion: ['', Validators.maxLength(1000)],
    // null = sin límite de tiempo
    tiempoLimiteMin: this.fb.control<number | null>(null, Validators.min(1)),
    penalizacionFallo: this.fb.control<PenalizacionFallo>('NINGUNA'),
    publicado: [false],
    etiquetaIds: this.fb.control<number[]>([]),
    // El orden del test es el de esta lista
    preguntas: this.fb.array<ReturnType<FormularioTest['nuevaPregunta']>>([], Validators.required),
  });

  /** Todas las etiquetas, para las casillas. */
  readonly etiquetas = signal<EtiquetaResponse[]>([]);

  /** Selector de preguntas: una página del banco (GET /preguntas). */
  readonly banco = signal<PageResponse<PreguntaResponse> | null>(null);
  private textoBanco = '';

  ngOnInit(): void {
    this.tests.etiquetas().subscribe({
      next: (lista) => this.etiquetas.set(lista),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
    this.cargarBanco(0);
    if (this.id()) {
      this.cargarTest();
    }
  }

  /** Una pregunta del test. El enunciado solo se usa para enseñarla; no se envía. */
  nuevaPregunta(preguntaId: number, enunciado: string, puntuacion = 1) {
    return this.fb.group({
      preguntaId: [preguntaId],
      enunciado: [enunciado],
      puntuacion: [puntuacion, [Validators.required, Validators.min(0.01)]],
    });
  }

  // ---------- Etiquetas ----------

  tieneEtiqueta(id: number): boolean {
    return this.form.controls.etiquetaIds.value.includes(id);
  }

  alternarEtiqueta(id: number, marcada: boolean): void {
    const actuales = this.form.controls.etiquetaIds.value.filter((e) => e !== id);
    this.form.controls.etiquetaIds.setValue(marcada ? [...actuales, id] : actuales);
  }

  // ---------- Selector de preguntas ----------

  cargarBanco(numeroPagina: number): void {
    this.preguntas.listar(numeroPagina, this.textoBanco).subscribe({
      next: (respuesta) => this.banco.set(respuesta),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  buscarEnBanco(texto: string): void {
    this.textoBanco = texto.trim();
    this.cargarBanco(0);
  }

  estaEnElTest(preguntaId: number): boolean {
    return this.form.controls.preguntas.value.some((p) => p.preguntaId === preguntaId);
  }

  anadirPregunta(pregunta: PreguntaResponse): void {
    if (!this.estaEnElTest(pregunta.id)) {
      this.form.controls.preguntas.push(this.nuevaPregunta(pregunta.id, pregunta.enunciado));
    }
  }

  quitarPregunta(posicion: number): void {
    this.form.controls.preguntas.removeAt(posicion);
  }

  /** Sube (-1) o baja (+1) una pregunta en el orden del test. */
  mover(posicion: number, salto: -1 | 1): void {
    const lista = this.form.controls.preguntas;
    const control = lista.at(posicion);
    lista.removeAt(posicion);
    lista.insert(posicion + salto, control);
  }

  // ---------- Cargar y guardar ----------

  cargarTest(): void {
    this.tests.findById(Number(this.id())).subscribe({
      next: (test) => {
        this.form.patchValue({
          nombre: test.nombre,
          descripcion: test.descripcion ?? '',
          tiempoLimiteMin: test.tiempoLimiteMin,
          penalizacionFallo: test.penalizacionFallo,
          publicado: test.publicado,
          etiquetaIds: test.etiquetas.map((e) => e.id),
        });
        this.form.controls.preguntas.clear();
        for (const p of [...test.preguntas].sort((a, b) => a.orden - b.orden)) {
          this.form.controls.preguntas.push(
            this.nuevaPregunta(p.preguntaId, p.enunciado, p.puntuacion),
          );
        }
      },
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      if (this.form.controls.preguntas.length === 0) {
        this.avisos.mostrar('Añade al menos una pregunta al test', 'error');
      }
      return;
    }
    const datos = this.form.getRawValue();
    const request: TestRequest = {
      nombre: datos.nombre.trim(),
      descripcion: datos.descripcion.trim() || undefined,
      tiempoLimiteMin: datos.tiempoLimiteMin || null,
      penalizacionFallo: datos.penalizacionFallo,
      publicado: datos.publicado,
      etiquetaIds: datos.etiquetaIds,
      preguntas: datos.preguntas.map((p) => ({
        preguntaId: p.preguntaId,
        puntuacion: p.puntuacion,
      })),
    };

    const peticion = this.id()
      ? this.tests.actualizar(Number(this.id()), request)
      : this.tests.crear(request);
    peticion.subscribe({
      next: (test) => {
        this.avisos.mostrar('Test guardado', 'exito');
        this.router.navigate(['/admin/tests', test.id]);
      },
      // Aquí llegan el 400 (pregunta o etiqueta que no existe) y el 409 (test ya realizado)
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }
}
