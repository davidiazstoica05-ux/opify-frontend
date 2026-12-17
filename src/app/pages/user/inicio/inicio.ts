import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { EstadisticasResponse } from '../../../core/models';
import { Estadisticas, OPCIONES_ULTIMAS } from '../../../core/services/estadisticas';

/** U1: panel de inicio con el resumen de aciertos y fallos y los accesos rápidos. */
@Component({
  selector: 'app-inicio',
  imports: [RouterLink],
  templateUrl: './inicio.html',
  styleUrl: './inicio.scss',
})
export class Inicio implements OnInit {
  private readonly estadisticas = inject(Estadisticas);
  private readonly avisos = inject(Avisos);

  readonly opciones = OPCIONES_ULTIMAS;
  /** Cuántas realizaciones recientes se tienen en cuenta (filtro 10 / 20 / 50). */
  readonly ultimas = signal<number>(OPCIONES_ULTIMAS[0]);
  /** Lo que devuelve el back. null hasta que llega la primera respuesta. */
  readonly datos = signal<EstadisticasResponse | null>(null);

  readonly hayDatos = computed(() => (this.datos()?.totalRealizaciones ?? 0) > 0);

  /** Qué parte de la barra ocupa cada resultado, en %. Con 0 preguntas contestadas, todo a 0. */
  readonly porcentajes = computed(() => {
    const d = this.datos();
    const total = (d?.aciertosTotales ?? 0) + (d?.fallosTotales ?? 0) + (d?.enBlancoTotales ?? 0);
    if (d === null || total === 0) {
      return { aciertos: 0, fallos: 0, enBlanco: 0 };
    }
    return {
      aciertos: (d.aciertosTotales / total) * 100,
      fallos: (d.fallosTotales / total) * 100,
      enBlanco: (d.enBlancoTotales / total) * 100,
    };
  });

  /** Los accesos rápidos llevan a las pantallas del menú lateral. */
  readonly accesos = [
    { texto: 'Catálogo de tests', enlace: '/app/tests' },
    { texto: 'Mis realizaciones', enlace: '/app/realizaciones' },
    { texto: 'Estadísticas', enlace: '/app/estadisticas' },
    { texto: 'Mis favoritos', enlace: '/app/favoritos' },
  ];

  ngOnInit(): void {
    this.cargar();
  }

  cambiarUltimas(valor: number): void {
    this.ultimas.set(valor);
    this.cargar();
  }

  private cargar(): void {
    this.estadisticas.mias(this.ultimas()).subscribe({
      next: (respuesta) => this.datos.set(respuesta),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }
}