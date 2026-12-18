import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideDynamicIcon } from '@lucide/angular';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { AdminResumenResponse } from '../../../core/models';
import { AdminResumen } from '../../../core/services/admin-resumen';
import { MENU_ADMIN } from '../../../layout/menu';

/** Enlaces del menú que no son gestiones: el propio panel y el perfil. */
const NO_SON_GESTION = ['/admin/panel', '/admin/perfil'];

/** A1: panel de administración, la pantalla de entrada del ADMIN. */
@Component({
  selector: 'app-panel-admin',
  imports: [DatePipe, DecimalPipe, RouterLink, LucideDynamicIcon],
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
