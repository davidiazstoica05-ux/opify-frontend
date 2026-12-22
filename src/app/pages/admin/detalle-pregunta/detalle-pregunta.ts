import { Component, OnInit, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucidePencil } from '@lucide/angular';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { PreguntaResponse } from '../../../core/models';
import { Preguntas } from '../../../core/services/preguntas';

/** A7: detalle de una pregunta del banco. */
@Component({
  selector: 'app-detalle-pregunta',
  imports: [RouterLink, LucidePencil],
  templateUrl: './detalle-pregunta.html',
  styleUrl: './detalle-pregunta.scss',
})
export class DetallePregunta implements OnInit {
  private readonly preguntas = inject(Preguntas);
  private readonly avisos = inject(Avisos);

  /** El :id de la ruta /admin/preguntas/:id (llega solo gracias a withComponentInputBinding). */
  readonly id = input.required<string>();

  /** La pregunta que devuelve el back. null mientras carga. */
  readonly pregunta = signal<PreguntaResponse | null>(null);

  ngOnInit(): void {
    this.preguntas.obtener(Number(this.id())).subscribe({
      next: (respuesta) => this.pregunta.set(respuesta),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }
}
