import { DatePipe, DecimalPipe, formatDate } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideDynamicIcon } from '@lucide/angular';
import { ChartConfiguration, ChartData } from 'chart.js';
import { BaseChartDirective, provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { AdminResumenResponse } from '../../../core/models';
import { AdminResumen } from '../../../core/services/admin-resumen';
import { MENU_ADMIN } from '../../../layout/menu';

/** Enlaces del menú que no son gestiones: el propio panel y el perfil. */
const NO_SON_GESTION = ['/admin/panel', '/admin/perfil'];

/** El mismo valor que --color-primary (_tokens.scss): Chart.js no entiende variables CSS. */
const COLOR_PRIMARIO = '#007932';

/** A1: panel de administración, la pantalla de entrada del ADMIN. */
@Component({
  selector: 'app-panel-admin',
  imports: [DatePipe, DecimalPipe, RouterLink, LucideDynamicIcon, BaseChartDirective],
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

  /** Los accesos salen del menú lateral, así solo hay un sitio donde cambiar las rutas. */
  protected readonly accesos = MENU_ADMIN.filter((item) => !NO_SON_GESTION.includes(item.ruta));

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
          backgroundColor: COLOR_PRIMARIO,
          tension: 0.3,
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

  protected readonly opcionesGrafica: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    // precision 0: el eje solo muestra números enteros
    scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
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
