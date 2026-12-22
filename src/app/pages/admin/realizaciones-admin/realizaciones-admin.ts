import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { LucideFunnel, LucideTrash2 } from '@lucide/angular';
import { filter, switchMap } from 'rxjs';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { PageResponse, RealizacionResumenResponse } from '../../../core/models';
import {
  FiltrosRealizaciones,
  HistorialRealizaciones,
} from '../../../core/services/historial-realizaciones';
import { ConfirmarBorrado } from '../../../shared/confirmar-borrado/confirmar-borrado';
import { Paginador } from '../../../shared/paginador/paginador';

/** Convierte lo escrito en un filtro en número; vacío o no numérico = sin filtrar (null). */
function aFiltro(texto: string): number | null {
  const limpio = texto.trim();
  if (limpio === '') {
    return null;
  }
  const numero = Number(limpio);
  return Number.isInteger(numero) && numero > 0 ? numero : null;
}

/** A12: realizaciones de todos los usuarios (y A13, el diálogo de borrado). */
@Component({
  selector: 'app-realizaciones-admin',
  imports: [DatePipe, DecimalPipe, Paginador, LucideFunnel, LucideTrash2],
  templateUrl: './realizaciones-admin.html',
  styleUrl: './realizaciones-admin.scss',
})
export class RealizacionesAdmin implements OnInit {
  private readonly historial = inject(HistorialRealizaciones);
  private readonly avisos = inject(Avisos);
  private readonly confirmar = inject(ConfirmarBorrado);

  /** Lo que devuelve el back. null hasta que llega la primera respuesta. */
  readonly pagina = signal<PageResponse<RealizacionResumenResponse> | null>(null);

  /** Los filtros que están aplicados ahora mismo. */
  private filtros: FiltrosRealizaciones = { usuarioId: null, testId: null };

  ngOnInit(): void {
    this.cargar(0);
  }

  cargar(numeroPagina: number): void {
    this.historial.listarTodas(numeroPagina, this.filtros).subscribe({
      next: (respuesta) => this.pagina.set(respuesta),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  /** Al cambiar un filtro se vuelve siempre a la primera página. */
  filtrar(usuario: string, test: string): void {
    this.filtros = { usuarioId: aFiltro(usuario), testId: aFiltro(test) };
    this.cargar(0);
  }

  borrar(realizacion: RealizacionResumenResponse): void {
    this.confirmar
      .abrir({
        titulo: `¿Eliminar la realización de ${realizacion.username}?`,
        mensaje: `Test «${realizacion.testNombre}». Se borrará también su corrección. Esta acción no se puede deshacer.`,
      })
      .pipe(
        filter(Boolean),
        switchMap(() => this.historial.borrar(realizacion.id)),
      )
      .subscribe({
        next: () => {
          this.avisos.mostrar('Realización eliminada', 'exito');
          this.recargarTrasBorrar();
        },
        error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
      });
  }

  /** Igual que en U6: si se borra el único elemento de una página que no es la primera, retrocede. */
  private recargarTrasBorrar(): void {
    const actual = this.pagina();
    const retroceder = actual !== null && actual.content.length === 1 && actual.page > 0;
    this.cargar(retroceder ? actual.page - 1 : (actual?.page ?? 0));
  }
}
