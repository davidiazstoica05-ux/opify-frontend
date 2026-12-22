import { DatePipe, DecimalPipe, formatDate, registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAward, LucideEye, LucideFileText, LucidePlay, LucideTarget } from '@lucide/angular';
import { ChartConfiguration, ChartData } from 'chart.js';
import { BaseChartDirective, provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { AuthService } from '../../../core/auth/auth-service';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { EstadisticasResponse, RealizacionResumenResponse } from '../../../core/models';
import { Estadisticas, OPCIONES_ULTIMAS } from '../../../core/services/estadisticas';
import { HistorialRealizaciones } from '../../../core/services/historial-realizaciones';

// Para pintar los números como en el Figma: 7,4 y 68 %
registerLocaleData(localeEs);

// Los mismos valores que _tokens.scss: Chart.js no entiende variables CSS.
const COLOR_PRIMARIO = '#007932';
const COLOR_BORDE = '#e2e2e2';
const COLOR_SUPERFICIE = '#ffffff';

/** Las tarjetas de arriba resumen los últimos 30 días (el periodo por defecto del back). */
const DIAS_RESUMEN = 30;
/** Filas de «Últimas realizaciones». */
const MAX_REALIZACIONES = 3;

/** U1: panel de inicio del USER. Medidas y colores del Figma «U1 · Inicio». */
@Component({
  selector: 'app-inicio',
  imports: [
    DatePipe,
    DecimalPipe,
    RouterLink,
    BaseChartDirective,
    LucideAward,
    LucideEye,
    LucideFileText,
    LucideTarget,
    LucidePlay,
  ],
  // Aquí y no en app.config: así Chart.js solo se descarga al abrir una pantalla con gráficas
  providers: [provideCharts(withDefaultRegisterables())],
  templateUrl: './inicio.html',
  styleUrl: './inicio.scss',
})
export class Inicio implements OnInit {
  private readonly estadisticas = inject(Estadisticas);
  private readonly historial = inject(HistorialRealizaciones);
  private readonly auth = inject(AuthService);
  private readonly avisos = inject(Avisos);

  protected readonly nombre = computed(() => this.auth.usuario()?.nombre ?? '');
  protected readonly opciones = OPCIONES_ULTIMAS;
  /** Cuántas realizaciones recientes salen en la gráfica (filtro 10 / 20 / 50). */
  protected readonly ultimas = signal<number>(OPCIONES_ULTIMAS[0]);

  /** Tarjetas y «Sigue practicando»: los últimos 30 días. */
  protected readonly resumen = signal<EstadisticasResponse | null>(null);
  /** Gráfica de evolución: las últimas N realizaciones finalizadas. */
  protected readonly evolucion = signal<EstadisticasResponse | null>(null);
  protected readonly ultimasRealizaciones = signal<RealizacionResumenResponse[]>([]);
  protected readonly fallo = signal(false);

  /** Finalizadas y en curso: la cifra grande de «Tests realizados». */
  protected readonly realizados = computed(() => {
    const r = this.resumen();
    return r ? r.totalRealizaciones + r.realizacionesEnCurso : 0;
  });

  /** Preguntas acertadas, falladas o en blanco. */
  protected readonly preguntas = computed(() => {
    const r = this.resumen();
    return r ? r.aciertosTotales + r.fallosTotales + r.enBlancoTotales : 0;
  });

  /** Qué parte de la barra ocupa cada resultado, en %. Con 0 preguntas, todo a 0. */
  protected readonly porcentajes = computed(() => {
    const r = this.resumen();
    const total = this.preguntas();
    if (r === null || total === 0) {
      return { aciertos: 0, fallos: 0, enBlanco: 0 };
    }
    return {
      aciertos: (r.aciertosTotales / total) * 100,
      fallos: (r.fallosTotales / total) * 100,
      enBlanco: (r.enBlancoTotales / total) * 100,
    };
  });

  /** Media, mejor, peor y tendencia (última nota menos la primera) de la gráfica. */
  protected readonly resumenGrafica = computed(() => {
    const puntos = this.evolucion()?.evolucion ?? [];
    if (puntos.length === 0) {
      return null;
    }
    const notas = puntos.map((p) => p.nota);
    return {
      media: this.evolucion()?.notaMedia ?? 0,
      mejor: Math.max(...notas),
      peor: Math.min(...notas),
      tendencia: notas[notas.length - 1] - notas[0],
    };
  });

  protected readonly grafica = computed<ChartData<'line'>>(() => {
    const puntos = this.evolucion()?.evolucion ?? [];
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

  /** Lo que dice la gráfica, en texto, para lectores de pantalla (un canvas no se puede leer). */
  protected readonly textoGrafica = computed(() => {
    const puntos = this.evolucion()?.evolucion ?? [];
    return `Evolución de tu nota. ${puntos.map((p) => `${p.testNombre}: ${p.nota}`).join(', ')}`;
  });

  /** Como en el Figma: solo las líneas horizontales, sin ejes. La fecha sale al pasar el ratón. */
  protected readonly opcionesGrafica: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      x: { display: false },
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
          afterLabel: (punto) => this.evolucion()?.evolucion[punto.dataIndex]?.testNombre ?? '',
        },
      },
    },
  };

  ngOnInit(): void {
    this.cargar();
  }

  protected cambiarUltimas(valor: number): void {
    this.ultimas.set(valor);
    this.cargarEvolucion();
  }

  protected cargar(): void {
    this.fallo.set(false);
    this.estadisticas.delPeriodo(DIAS_RESUMEN, null).subscribe({
      next: (respuesta) => this.resumen.set(respuesta),
      error: (err: unknown) => {
        this.fallo.set(true);
        this.avisos.mostrar(mensajeDeError(err), 'error');
      },
    });
    this.cargarEvolucion();
    // El back las manda de la más reciente a la más antigua: basta con la primera página
    this.historial.listarMias(0).subscribe({
      next: (pagina) => this.ultimasRealizaciones.set(pagina.content.slice(0, MAX_REALIZACIONES)),
      error: (err: unknown) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  /** «24:13»: minutos y segundos entre el inicio y el fin. «—» si sigue en curso. */
  protected duracion(r: RealizacionResumenResponse): string {
    if (r.fechaFin === null) {
      return '—';
    }
    const segundos = Math.round(
      (new Date(r.fechaFin).getTime() - new Date(r.fechaInicio).getTime()) / 1000,
    );
    const mm = Math.floor(segundos / 60);
    const ss = String(segundos % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  private cargarEvolucion(): void {
    this.estadisticas.mias(this.ultimas()).subscribe({
      next: (respuesta) => this.evolucion.set(respuesta),
      error: (err: unknown) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }
}
