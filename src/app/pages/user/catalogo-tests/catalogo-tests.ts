import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideChevronDown,
  LucideCircleHelp,
  LucideClock,
  LucideSearch,
  LucideTarget,
} from '@lucide/angular';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { EtiquetaResponse, PageResponse, TestResumenResponse } from '../../../core/models';
import { Tests } from '../../../core/services/tests';
import { BotonFavorito } from '../../../shared/boton-favorito/boton-favorito';
import { Paginador } from '../../../shared/paginador/paginador';

/** U2: catálogo de tests con buscador, filtro por etiqueta y paginador. */
@Component({
  selector: 'app-catalogo-tests',
  imports: [
    RouterLink,
    Paginador,
    BotonFavorito,
    LucideSearch,
    LucideChevronDown,
    LucideCircleHelp,
    LucideClock,
    LucideTarget,
  ],
  templateUrl: './catalogo-tests.html',
  styleUrl: './catalogo-tests.scss',
})
export class CatalogoTests implements OnInit {
  private readonly tests = inject(Tests);
  private readonly avisos = inject(Avisos);

  /** Lo que devuelve el back. null hasta que llega la primera respuesta. */
  readonly pagina = signal<PageResponse<TestResumenResponse> | null>(null);
  readonly etiquetas = signal<EtiquetaResponse[]>([]);

  /** Filtros activos: se mantienen al cambiar de página. */
  private texto = '';
  private etiquetaId: number | null = null;
  /** Etiqueta activa, para marcar el chip y el select. */
  readonly etiquetaActiva = signal<number | null>(null);

  ngOnInit(): void {
    this.tests.etiquetas().subscribe({
      next: (lista) => this.etiquetas.set(lista),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
    this.cargar(0);
  }

  cargar(numeroPagina: number): void {
    this.tests
      .findAll({ q: this.texto, etiqueta: this.etiquetaId, page: numeroPagina, size: 9 })
      .subscribe({
        next: (respuesta) => this.pagina.set(respuesta),
        error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
      });
  }

  buscar(texto: string): void {
    this.texto = texto.trim();
    this.cargar(0);
  }

  /** El <select> da el id como texto; "" es "Todas las etiquetas". */
  filtrarPorEtiqueta(valor: string): void {
    this.etiquetaId = valor ? Number(valor) : null;
    this.etiquetaActiva.set(this.etiquetaId);
    this.cargar(0);
  }
}
