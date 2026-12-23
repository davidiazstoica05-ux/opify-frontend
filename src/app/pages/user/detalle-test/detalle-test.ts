import { Component, OnInit, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucidePlay } from '@lucide/angular';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { PenalizacionFallo, TestDetalleResponse } from '../../../core/models';
import { Tests } from '../../../core/services/tests';
import { BotonFavorito } from '../../../shared/boton-favorito/boton-favorito';

/** Texto de cada penalización para mostrarlo en la ficha. */
const PENALIZACIONES: Record<PenalizacionFallo, string> = {
  NINGUNA: 'Sin penalización',
  UN_CUARTO: 'Cada fallo resta 1/4',
  UN_TERCIO: 'Cada fallo resta 1/3',
  MEDIA: 'Cada fallo resta 1/2',
};

/** U3: ficha de un test con el botón "Empezar" hacia U4. */
@Component({
  selector: 'app-detalle-test',
  imports: [RouterLink, BotonFavorito, LucidePlay],
  templateUrl: './detalle-test.html',
  styleUrl: './detalle-test.scss',
})
export class DetalleTest implements OnInit {
  private readonly tests = inject(Tests);
  private readonly avisos = inject(Avisos);

  /** El :id de la ruta /app/tests/:id (llega solo gracias a withComponentInputBinding). */
  readonly id = input.required<string>();

  /** El test que devuelve el back. null mientras carga. */
  readonly test = signal<TestDetalleResponse | null>(null);

  readonly penalizaciones = PENALIZACIONES;

  ngOnInit(): void {
    this.tests.findById(Number(this.id())).subscribe({
      next: (respuesta) => this.test.set(respuesta),
      // Un test sin publicar llega como 404: mostramos el mensaje del back
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  /** El corazón ya ha llamado a la API: guardamos el nuevo estado en la ficha. */
  alCambiarFavorito(favorito: boolean): void {
    this.test.update((t) => (t ? { ...t, favorito } : t));
  }
}
