import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { PenalizacionFallo, TestDetalleResponse } from '../../../core/models';
import { Tests } from '../../../core/services/tests';

/** Texto de cada penalización para mostrarlo en la ficha. */
const PENALIZACIONES: Record<PenalizacionFallo, string> = {
  NINGUNA: 'Sin penalización',
  UN_CUARTO: 'Cada fallo resta 1/4',
  UN_TERCIO: 'Cada fallo resta 1/3',
  MEDIA: 'Cada fallo resta 1/2',
};

/** A3: ficha del test para el ADMIN, con sus preguntas y puntuaciones. */
@Component({
  selector: 'app-detalle-test-admin',
  imports: [RouterLink, DatePipe],
  templateUrl: './detalle-test-admin.html',
  styleUrl: './detalle-test-admin.scss',
})
export class DetalleTestAdmin implements OnInit {
  private readonly tests = inject(Tests);
  private readonly avisos = inject(Avisos);

  /** El :id de la ruta /admin/tests/:id (llega solo gracias a withComponentInputBinding). */
  readonly id = input.required<string>();

  /** El test que devuelve el back. null mientras carga. */
  readonly test = signal<TestDetalleResponse | null>(null);

  readonly penalizaciones = PENALIZACIONES;

  ngOnInit(): void {
    this.tests.findById(Number(this.id())).subscribe({
      next: (respuesta) => this.test.set(respuesta),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }
}
