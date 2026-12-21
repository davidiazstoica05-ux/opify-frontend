import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LucideCheck, LucideCircleHelp, LucideClock, LucideX } from '@lucide/angular';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { RealizacionDetalleResponse, RespuestaUsuarioResponse } from '../../../core/models';
import { Realizaciones } from '../../../core/services/realizaciones';

type FiltroCorreccion = 'todas' | 'fallos' | 'blanco';

/** U5: nota y corrección de un test hecho. */
@Component({
  selector: 'app-resultado',
  imports: [RouterLink, DecimalPipe, DatePipe, LucideCheck, LucideX, LucideCircleHelp, LucideClock],
  templateUrl: './resultado.html',
  styleUrl: './resultado.scss',
})
export class Resultado implements OnInit {
  private readonly realizaciones = inject(Realizaciones);
  private readonly route = inject(ActivatedRoute);
  private readonly avisos = inject(Avisos);

  // La corrección que devuelve el back (llega más tarde, por eso es signal).
  readonly resultado = signal<RealizacionDetalleResponse | null>(null);

  /** Filtro de la corrección: todas, solo fallos o solo en blanco. */
  readonly filtro = signal<FiltroCorreccion>('todas');

  /** Número de cada pregunta dentro del test (se mantiene aunque se filtre). */
  readonly respuestas = computed(() =>
    (this.resultado()?.respuestas ?? []).map((respuesta, i) => ({ respuesta, numero: i + 1 })),
  );

  readonly visibles = computed(() => {
    const filtro = this.filtro();
    return this.respuestas().filter(({ respuesta }) =>
      filtro === 'todas'
        ? true
        : filtro === 'blanco'
          ? this.enBlanco(respuesta)
          : !respuesta.correcta && !this.enBlanco(respuesta),
    );
  });

  // Al entrar: lee el id de la URL y pide la corrección.
  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.realizaciones.obtener(id).subscribe({
      next: (r) => this.resultado.set(r),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  enBlanco(r: RespuestaUsuarioResponse): boolean {
    return r.opcionesMarcadas.length === 0;
  }

  /** Estado de una pregunta: sirve para el color de su etiqueta. */
  estado(r: RespuestaUsuarioResponse): 'correcta' | 'incorrecta' | 'blanco' {
    return this.enBlanco(r) ? 'blanco' : r.correcta ? 'correcta' : 'incorrecta';
  }

  letra(posicion: number): string {
    return String.fromCharCode(65 + posicion);
  }

  /** Duración mm:ss entre inicio y fin. */
  duracion(): string {
    const r = this.resultado()?.resumen;
    if (!r?.fechaFin) {
      return '—';
    }
    const total = Math.max(
      0,
      Math.round((new Date(r.fechaFin).getTime() - new Date(r.fechaInicio).getTime()) / 1000),
    );
    return `${Math.floor(total / 60)
      .toString()
      .padStart(2, '0')}:${(total % 60).toString().padStart(2, '0')}`;
  }
}
