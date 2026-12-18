import { DatePipe, DecimalPipe, formatDate, registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideCircleQuestionMark,
  LucideClock,
  LucideEye,
  LucideFileText,
  LucidePlus,
  LucideUsers,
} from '@lucide/angular';
import { ChartConfiguration, ChartData } from 'chart.js';
import { BaseChartDirective, provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { AdminResumenResponse } from '../../../core/models';
import { AdminResumen } from '../../../core/services/admin-resumen';

// Para pintar los números como en el Figma: 1.204 y 6,4
registerLocaleData(localeEs);

// Los mismos valores que _tokens.scss: Chart.js no entiende variables CSS.
const COLOR_PRIMARIO = '#007932';
const COLOR_BORDE = '#e2e2e2';
const COLOR_SUPERFICIE = '#ffffff';

/** A1: panel de administración, la pantalla de entrada del ADMIN. */
@Component({
  selector: 'app-panel-admin',
  imports: [
    DatePipe,
    DecimalPipe,
    RouterLink,
    BaseChartDirective,
    LucideCircleQuestionMark,
    LucideClock,
    LucideEye,
    LucideFileText,
    LucidePlus,
    LucideUsers,
  ],
  // Aquí y no en app.config: así Chart.js solo se descarga al abrir una pantalla con gráficas
  providers: [provideCharts(withDefaultRegisterables())],
  templateUrl: './panel-admin.html',
  styleUrl: './panel-admin.scss',
})
export class PanelAdmin implements OnInit {
  private readonly adminResumen = inject(AdminResumen);
  private readonly avisos = inject(Avisos);

  /** Lo que devuelve el back. null hasta que llega la respuesta. */
  protected readonly resumen = signal<AdminResumenResponse | null>(null);

  /** true si la petición ha fallado: se ofrece "Reintentar". */
  protected readonly fallo = signal(false);

  /** El back no manda los borradores: son los tests que no están publicados. */
  protected readonly borradores = computed(() => {
    const r = this.resumen();
    return r ? r.totalTests - r.testsPublicados : 0;
  });

  /** Las etiquetas "dd/MM" de los 14 días y cuántas realizaciones hubo en cada uno. */
  protected readonly grafica = computed<ChartData<'line'>>(() => {
    const dias = this.resumen()?.realizacionesPorDia ?? [];
    return {
      labels: dias.map((d) => formatDate(d.fecha, 'dd/MM', 'en-US')),
      datasets: [
        {
          label: 'Realizaciones',
          data: dias.map((d) => d.total),
          borderColor: COLOR_PRIMARIO,
          borderWidth: 2,
          // Área bajo la línea, con el color principal al 10 %
          fill: true,
          backgroundColor: `${COLOR_PRIMARIO}1a`,
          pointBackgroundColor: COLOR_SUPERFICIE,
          pointBorderColor: COLOR_PRIMARIO,
          pointBorderWidth: 2,
        },
      ],
    };
  });

  /** Lo que dice la gráfica, en texto, para lectores de pantalla (un canvas no se puede leer). */
  protected readonly textoGrafica = computed(() => {
    const { labels, datasets } = this.grafica();
    const puntos = (labels ?? []).map((dia, i) => `${dia}: ${datasets[0].data[i]}`);
    return `Realizaciones por día. ${puntos.join(', ')}`;
  });

  /** Como en el Figma: solo las líneas horizontales, sin ejes. El día sale al pasar el ratón. */
  protected readonly opcionesGrafica: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    scales: {
      x: { display: false },
      y: {
        beginAtZero: true,
        border: { display: false },
        grid: { color: COLOR_BORDE },
        ticks: { display: false, maxTicksLimit: 5 },
      },
    },
    // Margen para que no se corten los puntos de los extremos
    layout: { padding: 5 },
    plugins: { legend: { display: false } },
  };

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.fallo.set(false);
    this.adminResumen.obtener().subscribe({
      next: (resumen) => this.resumen.set(resumen),
      error: (err: unknown) => {
        this.fallo.set(true);
        this.avisos.mostrar(mensajeDeError(err), 'error');
      },
    });
  }
}
