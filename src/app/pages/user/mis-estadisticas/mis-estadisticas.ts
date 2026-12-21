import { DecimalPipe, formatDate, registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { LucideCheck, LucideClock, LucideFileText, LucideTarget } from '@lucide/angular';
import { Chart, ChartConfiguration, ChartData, Plugin } from 'chart.js';
import { BaseChartDirective, provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { EstadisticasResponse, EtiquetaResponse } from '../../../core/models';
import { Estadisticas, OPCIONES_DIAS } from '../../../core/services/estadisticas';
import { Etiquetas } from '../../../core/services/etiquetas';

// Para pintar los números como en el Figma: 7,4 y 68 %
registerLocaleData(localeEs);

// Los mismos valores que _tokens.scss: Chart.js no entiende variables CSS.
const COLOR_PRIMARIO = '#007932';
const COLOR_EXITO = '#368f3f';
const COLOR_PELIGRO = '#d92d20';
const COLOR_AVISO = '#b54708';
const COLOR_BORDE = '#e2e2e2';
const COLOR_SUPERFICIE = '#ffffff';
const COLOR_TEXTO = '#2e2925';
const COLOR_TEXTO_SECUNDARIO = '#555559';
const FUENTE = "'Plus Jakarta Sans', system-ui, sans-serif";

/** Texto del desplegable «Periodo» para cada valor de ?dias=. */
const TEXTO_DIAS: Record<number, string> = {
  7: 'Últimos 7 días',
  30: 'Últimos 30 días',
  90: 'Últimos 90 días',
  365: 'Último año',
};

/** Color de una barra según el % de aciertos: verde ≥ 70, naranja ≥ 50, rojo por debajo. */
function colorAciertos(porcentaje: number): string {
  if (porcentaje >= 70) return COLOR_EXITO;
  if (porcentaje >= 50) return COLOR_AVISO;
  return COLOR_PELIGRO;
}

/** Escribe el % encima de cada barra (Chart.js no lo hace solo). */
const porcentajeEncima: Plugin<'bar'> = {
  id: 'porcentajeEncima',
  afterDatasetsDraw(chart: Chart<'bar'>) {
    const { ctx } = chart;
    ctx.save();
    ctx.font = `500 11px ${FUENTE}`;
    ctx.fillStyle = COLOR_TEXTO;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    chart.getDatasetMeta(0).data.forEach((barra, i) => {
      const valor = chart.data.datasets[0].data[i] as number;
      ctx.fillText(`${Math.round(valor)}%`, barra.x, barra.y - 6);
    });
    ctx.restore();
  },
};

/** U8: estadísticas del usuario. Medidas y colores del Figma «U8 · Estadísticas». */
@Component({
  selector: 'app-mis-estadisticas',
  imports: [DecimalPipe, BaseChartDirective, LucideCheck, LucideClock, LucideFileText, LucideTarget],
  // Aquí y no en app.config: así Chart.js solo se descarga al abrir una pantalla con gráficas
  providers: [provideCharts(withDefaultRegisterables())],
  templateUrl: './mis-estadisticas.html',
  styleUrl: './mis-estadisticas.scss',
})
export class MisEstadisticas implements OnInit {
  private readonly estadisticas = inject(Estadisticas);
  private readonly etiquetasApi = inject(Etiquetas);
  private readonly avisos = inject(Avisos);

  protected readonly opcionesDias = OPCIONES_DIAS;
  protected readonly textoDias = TEXTO_DIAS;
  /** Filtro «Periodo» (días). Por defecto 30, como el back. */
  protected readonly dias = signal<number>(30);
  /** Filtro «Etiqueta». null = todas. */
  protected readonly etiquetaId = signal<number | null>(null);
  protected readonly etiquetas = signal<EtiquetaResponse[]>([]);

  /** Lo que devuelve el back. null hasta que llega la primera respuesta. */
  protected readonly datos = signal<EstadisticasResponse | null>(null);
  protected readonly fallo = signal(false);

  protected readonly hayDatos = computed(() => (this.datos()?.totalRealizaciones ?? 0) > 0);

  /** Finalizadas y en curso: la cifra grande de «Tests realizados». */
  protected readonly realizados = computed(() => {
    const d = this.datos();
    return d ? d.totalRealizaciones + d.realizacionesEnCurso : 0;
  });

  /** Preguntas acertadas, falladas o en blanco de las realizaciones finalizadas. */
  protected readonly preguntas = computed(() => {
    const d = this.datos();
    return d ? d.aciertosTotales + d.fallosTotales + d.enBlancoTotales : 0;
  });

  /** Diferencia de nota con el periodo anterior, o null si el back no la manda. */
  protected readonly diferencia = computed(() => {
    const d = this.datos();
    return d && d.notaMediaAnterior !== null ? d.notaMedia - d.notaMediaAnterior : null;
  });

  /** «mes anterior» con 30 días, como en el Figma; si no, «periodo anterior». */
  protected readonly textoAnterior = computed(() =>
    this.dias() === 30 ? 'mes anterior' : 'periodo anterior',
  );

  /** Línea con el área rellena: la nota de cada realización, de la más antigua a la más nueva. */
  protected readonly evolucion = computed<ChartData<'line'>>(() => {
    const puntos = this.datos()?.evolucion ?? [];
    return {
      labels: puntos.map((p) => formatDate(p.fecha, 'dd/MM', 'es')),
      datasets: [
        {
          label: 'Nota',
          data: puntos.map((p) => p.nota),
          borderColor: COLOR_PRIMARIO,
          borderWidth: 2,
          fill: true,
          backgroundColor: `${COLOR_PRIMARIO}1a`,
          pointBackgroundColor: COLOR_SUPERFICIE,
          pointBorderColor: COLOR_PRIMARIO,
          pointBorderWidth: 2,
          pointRadius: 4,
        },
      ],
    };
  });

  /** Barras: % de aciertos por etiqueta, cada una con el color de su nivel. */
  protected readonly porEtiqueta = computed<ChartData<'bar'>>(() => {
    const etiquetas = this.datos()?.porEtiqueta ?? [];
    return {
      labels: etiquetas.map((e) => e.etiqueta),
      datasets: [
        {
          label: '% de aciertos',
          data: etiquetas.map((e) => e.porcentajeAciertos),
          backgroundColor: etiquetas.map((e) => colorAciertos(e.porcentajeAciertos)),
          borderRadius: 4,
          maxBarThickness: 56,
        },
      ],
    };
  });

  /** Donut: aciertos, fallos y en blanco. La leyenda va aparte, en HTML. */
  protected readonly resultados = computed<ChartData<'doughnut'>>(() => {
    const d = this.datos();
    return {
      labels: ['Aciertos', 'Fallos', 'En blanco'],
      datasets: [
        {
          data: [d?.aciertosTotales ?? 0, d?.fallosTotales ?? 0, d?.enBlancoTotales ?? 0],
          backgroundColor: [COLOR_EXITO, COLOR_PELIGRO, COLOR_AVISO],
          borderColor: COLOR_SUPERFICIE,
          borderWidth: 2,
        },
      ],
    };
  });

  /** Lo que dicen las gráficas, en texto, para lectores de pantalla (un canvas no se puede leer). */
  protected readonly textoEvolucion = computed(() => {
    const puntos = this.datos()?.evolucion ?? [];
    return `Evolución de la nota. ${puntos.map((p) => `${p.testNombre}: ${p.nota}`).join(', ')}`;
  });

  protected readonly textoEtiquetas = computed(() => {
    const etiquetas = this.datos()?.porEtiqueta ?? [];
    const barras = etiquetas.map((e) => `${e.etiqueta}: ${Math.round(e.porcentajeAciertos)} %`);
    return `Aciertos por etiqueta. ${barras.join(', ')}`;
  });

  protected readonly opcionesEvolucion: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      x: {
        border: { display: false },
        grid: { display: false },
        ticks: { color: COLOR_TEXTO_SECUNDARIO, font: { family: FUENTE, size: 11 } },
      },
      y: {
        min: 0,
        max: 10,
        border: { display: false },
        grid: { color: COLOR_BORDE },
        ticks: { display: false, stepSize: 2.5 },
      },
    },
    layout: { padding: 5 },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          afterLabel: (punto) => this.datos()?.evolucion[punto.dataIndex]?.testNombre ?? '',
        },
      },
    },
  };

  protected readonly opcionesPorEtiqueta: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    // Hueco arriba para el % de la barra más alta
    layout: { padding: { top: 22 } },
    scales: {
      x: {
        border: { display: false },
        grid: { display: false },
        ticks: { color: COLOR_TEXTO, font: { family: FUENTE, size: 11 } },
      },
      y: { display: false, min: 0, max: 100 },
    },
    plugins: { legend: { display: false } },
  };

  protected readonly pluginsPorEtiqueta = [porcentajeEncima];

  protected readonly opcionesResultados: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '68%',
    plugins: { legend: { display: false } },
  };

  ngOnInit(): void {
    this.etiquetasApi.listar().subscribe({
      next: (etiquetas) => this.etiquetas.set(etiquetas),
      error: (err: unknown) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
    this.cargar();
  }

  /** % de una cantidad sobre el total de preguntas (0 si no hay). */
  protected porcentaje(cantidad: number): number {
    const total = this.preguntas();
    return total ? (cantidad / total) * 100 : 0;
  }

  protected cambiarDias(valor: string): void {
    this.dias.set(Number(valor));
    this.cargar();
  }

  protected cambiarEtiqueta(valor: string): void {
    this.etiquetaId.set(valor ? Number(valor) : null);
    this.cargar();
  }

  protected cargar(): void {
    this.fallo.set(false);
    this.estadisticas.delPeriodo(this.dias(), this.etiquetaId()).subscribe({
      next: (respuesta) => this.datos.set(respuesta),
      error: (err: unknown) => {
        this.fallo.set(true);
        this.avisos.mostrar(mensajeDeError(err), 'error');
      },
    });
  }
}
