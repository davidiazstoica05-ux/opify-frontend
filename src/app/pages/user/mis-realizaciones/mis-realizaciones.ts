import { DecimalPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideEye, LucideTrash2 } from '@lucide/angular';
import { filter, switchMap } from 'rxjs';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { PageResponse, RealizacionResumenResponse } from '../../../core/models';
import { HistorialRealizaciones } from '../../../core/services/historial-realizaciones';
import { ConfirmarBorrado } from '../../../shared/confirmar-borrado/confirmar-borrado';
import { Paginador } from '../../../shared/paginador/paginador';

/** U6: mis realizaciones (y U7, el diálogo de borrado). */
@Component({
  selector: 'app-mis-realizaciones',
  imports: [DatePipe, DecimalPipe, RouterLink, Paginador, LucideEye, LucideTrash2],
  templateUrl: './mis-realizaciones.html',
  styleUrl: './mis-realizaciones.scss',
})
export class MisRealizaciones implements OnInit {
  private readonly historial = inject(HistorialRealizaciones);
  private readonly avisos = inject(Avisos);
  private readonly confirmar = inject(ConfirmarBorrado);

  /** Lo que devuelve el back. null hasta que llega la primera respuesta. */
  readonly pagina = signal<PageResponse<RealizacionResumenResponse> | null>(null);

  ngOnInit(): void {
    this.cargar(0);
  }

  cargar(numeroPagina: number): void {
    this.historial.listarMias(numeroPagina).subscribe({
      next: (respuesta) => this.pagina.set(respuesta),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  /** Duración mm:ss entre inicio y fin; "—" si todavía está en curso. */
  duracion(r: RealizacionResumenResponse): string {
    if (!r.fechaFin) {
      return '—';
    }
    const total = Math.max(
      0,
      Math.round((new Date(r.fechaFin).getTime() - new Date(r.fechaInicio).getTime()) / 1000),
    );
    const min = Math.floor(total / 60);
    const seg = total % 60;
    return `${min.toString().padStart(2, '0')}:${seg.toString().padStart(2, '0')}`;
  }

  /** Clase del badge de la nota: verde si aprueba (>= 5), rojo si suspende. */
  claseNota(r: RealizacionResumenResponse): string {
    if (r.estado !== 'FINALIZADA') {
      return 'badge';
    }
    return r.nota >= 5 ? 'badge badge--verde' : 'badge badge--rojo';
  }

  borrar(realizacion: RealizacionResumenResponse): void {
    this.confirmar
      .abrir({
        titulo: `¿Eliminar tu realización de «${realizacion.testNombre}»?`,
        mensaje: 'Se borrará también su corrección. Esta acción no se puede deshacer.',
      })
      .pipe(
        filter(Boolean), // si cancela, aquí se para
        switchMap(() => this.historial.borrar(realizacion.id)), // si confirma, llama a la API
      )
      .subscribe({
        next: () => {
          this.avisos.mostrar('Realización eliminada', 'exito');
          this.recargarTrasBorrar();
        },
        error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
      });
  }

  /**
   * Vuelve a pedir la página en la que estábamos. Si acabamos de borrar el único elemento
   * de una página que no es la primera, esa página ya no existe: retrocedemos una.
   */
  private recargarTrasBorrar(): void {
    const actual = this.pagina();
    const retroceder = actual !== null && actual.content.length === 1 && actual.page > 0;
    this.cargar(retroceder ? actual.page - 1 : (actual?.page ?? 0));
  }
}