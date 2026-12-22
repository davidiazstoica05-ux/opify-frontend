import { DatePipe, DecimalPipe, registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  LucideClock,
  LucideEye,
  LucideFileText,
  LucidePencil,
  LucideTarget,
  LucideTrash2,
} from '@lucide/angular';
import { EMPTY, expand, reduce } from 'rxjs';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { PageResponse, RealizacionResumenResponse, UsuarioResponse } from '../../../core/models';
import { HistorialRealizaciones } from '../../../core/services/historial-realizaciones';
import { Usuarios } from '../../../core/services/usuarios';
import { ConfirmarBorrado } from '../../../shared/confirmar-borrado/confirmar-borrado';
import { Paginador } from '../../../shared/paginador/paginador';

// Para pintar la nota como en el Figma: 7,4
registerLocaleData(localeEs);

/** Filas de la tabla que se ven a la vez. */
const FILAS = 10;

/** "11 h"; por debajo de una hora, "25 min". */
function duracion(ms: number): string {
  const minutos = Math.round(ms / 60_000);
  return minutos < 60 ? `${minutos} min` : `${Math.round(minutos / 60)} h`;
}

/** A15: ficha de un usuario. A17 (borrar) también se puede abrir desde aquí. */
@Component({
  selector: 'app-detalle-usuario',
  imports: [
    RouterLink,
    DatePipe,
    DecimalPipe,
    Paginador,
    LucideClock,
    LucideEye,
    LucideFileText,
    LucideTarget,
    LucidePencil,
    LucideTrash2,
  ],
  templateUrl: './detalle-usuario.html',
  styleUrl: './detalle-usuario.scss',
})
export class DetalleUsuario implements OnInit {
  private readonly usuarios = inject(Usuarios);
  private readonly historial = inject(HistorialRealizaciones);
  private readonly avisos = inject(Avisos);
  private readonly confirmar = inject(ConfirmarBorrado);
  private readonly router = inject(Router);

  /** El :id de la ruta /admin/usuarios/:id (withComponentInputBinding). */
  readonly id = input.required<string>();

  readonly usuario = signal<UsuarioResponse | null>(null);

  /** Todas las del usuario, de más reciente a más antigua. null hasta que llegan. */
  readonly realizaciones = signal<RealizacionResumenResponse[] | null>(null);
  readonly falloRealizaciones = signal(false);

  private readonly numeroPagina = signal(0);

  /** Nota media y tiempo total: solo cuentan las finalizadas. */
  readonly cifras = computed(() => {
    const todas = this.realizaciones();
    if (!todas) {
      return null;
    }
    const finalizadas = todas.filter((r) => r.estado === 'FINALIZADA');
    const notas = finalizadas.reduce((suma, r) => suma + r.nota, 0);
    const tiempo = finalizadas.reduce(
      (suma, r) => (r.fechaFin ? suma + Date.parse(r.fechaFin) - Date.parse(r.fechaInicio) : suma),
      0,
    );
    return {
      total: todas.length,
      notaMedia: finalizadas.length ? notas / finalizadas.length : null,
      tiempoTotal: duracion(tiempo),
    };
  });

  readonly pagina = computed<PageResponse<RealizacionResumenResponse>>(() => {
    const todas = this.realizaciones() ?? [];
    const page = this.numeroPagina();
    const totalPages = Math.ceil(todas.length / FILAS);
    return {
      content: todas.slice(page * FILAS, (page + 1) * FILAS),
      page,
      size: FILAS,
      totalElements: todas.length,
      totalPages,
      first: page === 0,
      last: page >= totalPages - 1,
    };
  });

  ngOnInit(): void {
    const id = Number(this.id());
    this.usuarios.obtener(id).subscribe({
      next: (u) => this.usuario.set(u),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
    // La API pagina y las cifras necesitan todas: se piden las páginas una detrás de otra
    this.historial
      .listarDeUsuario(id, 0)
      .pipe(
        expand((p) => (p.last ? EMPTY : this.historial.listarDeUsuario(id, p.page + 1))),
        reduce((todas, p) => todas.concat(p.content), [] as RealizacionResumenResponse[]),
      )
      .subscribe({
        next: (todas) => this.realizaciones.set(todas),
        error: (err) => {
          this.falloRealizaciones.set(true);
          this.avisos.mostrar(mensajeDeError(err), 'error');
        },
      });
  }

  cambiarPagina(numero: number): void {
    this.numeroPagina.set(numero);
  }

  borrar(u: UsuarioResponse): void {
    this.confirmar
      .abrir({
        titulo: `¿Eliminar a ${u.username}?`,
        mensaje: 'Se borrarán también sus favoritos. Esta acción no se puede deshacer.',
      })
      .subscribe((confirmado) => {
        if (!confirmado) {
          return;
        }
        this.usuarios.borrar(u.id).subscribe({
          next: () => {
            this.avisos.mostrar('Usuario eliminado', 'exito');
            this.router.navigate(['/admin/usuarios']);
          },
          error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
        });
      });
  }
}
