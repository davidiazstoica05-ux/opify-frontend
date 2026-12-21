import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { LucideEye, LucideHeart } from '@lucide/angular';
import { RouterLink } from '@angular/router';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import {
  PenalizacionFallo,
  RealizacionResumenResponse,
  TestDetalleResponse,
} from '../../../core/models';
import { Favoritos } from '../../../core/services/favoritos';
import { HistorialRealizaciones } from '../../../core/services/historial-realizaciones';
import { Tests } from '../../../core/services/tests';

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
  imports: [RouterLink, DatePipe, DecimalPipe, LucideEye, LucideHeart],
  templateUrl: './detalle-test.html',
  styleUrl: './detalle-test.scss',
})
export class DetalleTest implements OnInit {
  private readonly tests = inject(Tests);
  private readonly avisos = inject(Avisos);
  private readonly favoritos = inject(Favoritos);
  private readonly historial = inject(HistorialRealizaciones);

  /** El :id de la ruta /app/tests/:id (llega solo gracias a withComponentInputBinding). */
  readonly id = input.required<string>();

  /** El test que devuelve el back. null mientras carga. */
  readonly test = signal<TestDetalleResponse | null>(null);

  readonly penalizaciones = PENALIZACIONES;

  /** Mis realizaciones ya finalizadas de este test (panel "Tus intentos"). */
  readonly intentos = signal<RealizacionResumenResponse[]>([]);
  readonly mejorNota = computed(() => {
    const notas = this.intentos().map((r) => r.nota);
    return notas.length ? Math.max(...notas) : null;
  });

  readonly enviandoFavorito = signal(false);

  ngOnInit(): void {
    this.tests.findById(Number(this.id())).subscribe({
      next: (respuesta) => this.test.set(respuesta),
      // Un test sin publicar llega como 404: mostramos el mensaje del back
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
    // El back no filtra "mias" por test: pedimos la primera página y nos quedamos con las de este test.
    this.historial.listarMias(0).subscribe({
      next: (pagina) =>
        this.intentos.set(
          pagina.content.filter(
            (r) => r.testId === Number(this.id()) && r.estado === 'FINALIZADA',
          ),
        ),
    });
  }

  /** Botón "Añadir a favoritos" / "En favoritos". */
  alternarFavorito(): void {
    const t = this.test();
    if (!t) {
      return;
    }
    const nuevo = !t.favorito;
    this.enviandoFavorito.set(true);
    (nuevo ? this.favoritos.marcar(t.id) : this.favoritos.quitar(t.id)).subscribe({
      next: () => {
        this.alCambiarFavorito(nuevo);
        this.enviandoFavorito.set(false);
      },
      error: (err) => {
        this.avisos.mostrar(mensajeDeError(err), 'error');
        this.enviandoFavorito.set(false);
      },
    });
  }

  /** El corazón ya ha llamado a la API: guardamos el nuevo estado en la ficha. */
  alCambiarFavorito(favorito: boolean): void {
    this.test.update((t) => (t ? { ...t, favorito } : t));
  }
}
