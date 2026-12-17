import { formatDate } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ChartConfiguration, ChartData } from 'chart.js';
import { BaseChartDirective, provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { EstadisticasResponse } from '../../../core/models';
import { Estadisticas, OPCIONES_ULTIMAS } from '../../../core/services/estadisticas';

// Mismos colores que los tokens de src/styles/_tokens.scss (Chart.js necesita el valor, no la variable)
const COLOR_PRIMARIO = '#007932';
const COLOR_ACIERTO = '#368f3f';
const COLOR_FALLO = '#d92d20';
const COLOR_EN_BLANCO = '#c4c4c4';

/** U8: estadísticas del usuario con tres gráficas (evolución, por etiqueta y aciertos/fallos). */
@Component({
  selector: 'app-mis-estadisticas',
  imports: [BaseChartDirective],
  // Registra los tipos de gráfica de Chart.js (línea, barras, donut) para esta pantalla
  providers: [provideCharts(withDefaultRegisterables())],
  templateUrl: './mis-estadisticas.html',
  styleUrl: './mis-estadisticas.scss',
})
export class MisEstadisticas implements OnInit {
  private readonly estadisticas = inject(Estadisticas);
  private readonly avisos = inject(Avisos);

  readonly opciones = OPCIONES_ULTIMAS;
  /** Cuántas realizaciones recientes se tienen en cuenta (filtro 10 / 20 / 50). */
  readonly ultimas = signal<number>(OPCIONES_ULTIMAS[0]);
  /** Lo que devuelve el back. null hasta que llega la primera respuesta. */
  readonly datos = signal<EstadisticasResponse | null>(null);

  readonly hayDatos = computed(() => (this.datos()?.totalRealizaciones ?? 0) > 0);

  /** Línea: la nota de cada realización, de la más antigua a la más nueva. */
  readonly evolucion = computed<ChartData<'line'>>(() => {
    const puntos = this.datos()?.evolucion ?? [];
    return {
      labels: puntos.map((p) => formatDate(p.fecha, 'dd/MM', 'en-US')),
      datasets: [
        {
          label: 'Nota',
          data: puntos.map((p) => p.nota),
          borderColor: COLOR_PRIMARIO,
          backgroundColor: COLOR_PRIMARIO,
          tension: 0.3,
        },
      ],
    };
  });

  /** Barras: nota media de cada etiqueta. */
  readonly porEtiqueta = computed<ChartData<'bar'>>(() => {
    const etiquetas = this.datos()?.porEtiqueta ?? [];
    return {
      labels: etiquetas.map((e) => e.etiqueta),
      datasets: [
        {
          label: 'Nota media',
          data: etiquetas.map((e) => e.notaMedia),
          backgroundColor: COLOR_PRIMARIO,
        },
      ],
    };
  });

  /** Donut: total de aciertos, fallos y preguntas en blanco. */
  readonly resultados = computed<ChartData<'doughnut'>>(() => {
    const d = this.datos();
    return {
      labels: ['Aciertos', 'Fallos', 'En blanco'],
      datasets: [
        {
          data: [d?.aciertosTotales ?? 0, d?.fallosTotales ?? 0, d?.enBlancoTotales ?? 0],
          backgroundColor: [COLOR_ACIERTO, COLOR_FALLO, COLOR_EN_BLANCO],
        },
      ],
    };
  });

  /** Las notas van de 0 a 10; al pasar el ratón por un punto se ve de qué test es. */
  readonly opcionesEvolucion: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    scales: { y: { min: 0, max: 10 } },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          afterLabel: (punto) => this.datos()?.evolucion[punto.dataIndex]?.testNombre ?? '',
        },
      },
    },
  };

  readonly opcionesPorEtiqueta: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    scales: { y: { min: 0, max: 10 } },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          afterLabel: (barra) =>
            `${this.datos()?.porEtiqueta[barra.dataIndex]?.realizaciones ?? 0} realizaciones`,
        },
      },
    },
  };

  readonly opcionesResultados: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' } },
  };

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