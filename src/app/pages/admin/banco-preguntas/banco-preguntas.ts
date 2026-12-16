import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { PageResponse, PreguntaResponse } from '../../../core/models';
import { Preguntas } from '../../../core/services/preguntas';
import { ConfirmarBorrado } from '../../../shared/confirmar-borrado/confirmar-borrado';
import { Paginador } from '../../../shared/paginador/paginador';

/** A6: banco de preguntas. */
@Component({
  selector: 'app-banco-preguntas',
  imports: [RouterLink, Paginador],
  templateUrl: './banco-preguntas.html',
  styleUrl: './banco-preguntas.scss',
})
export class BancoPreguntas implements OnInit {
  private readonly preguntas = inject(Preguntas);
  private readonly avisos = inject(Avisos);
  private readonly confirmar = inject(ConfirmarBorrado);

  /** Lo que devuelve el back. null hasta que llega la primera respuesta. */
  readonly pagina = signal<PageResponse<PreguntaResponse> | null>(null);

  /** El texto buscado ahora mismo. */
  texto = '';

  ngOnInit(): void {
    this.cargar(0);
  }

  cargar(numeroPagina: number): void {
    this.preguntas.listar(numeroPagina, this.texto).subscribe({
      next: (respuesta) => this.pagina.set(respuesta),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  buscar(texto: string): void {
    this.texto = texto.trim();
    this.cargar(0);
  }

  borrar(pregunta: PreguntaResponse): void {
    // 1. Preguntamos al admin
    this.confirmar
      .abrir({
        titulo: '¿Eliminar esta pregunta?',
        mensaje: 'Esta acción no se puede deshacer.',
      })
      .subscribe((confirmado) => {
        if (!confirmado) {
          return;
        }
        // 2. Si ha dicho que sí, llamamos a la API
        this.preguntas.borrar(pregunta.id).subscribe({
          next: () => {
            this.avisos.mostrar('Pregunta eliminada', 'exito');
            this.cargar(0);
          },
          // Aquí llega el 409 con el mensaje del back
          error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
        });
      });
  }
}
