import { Component, computed, input, output } from '@angular/core';
import { LucideChevronLeft, LucideChevronRight } from '@lucide/angular';
import { PageResponse } from '../../core/models';

/** Cuántos botones de número se ven como máximo (Figma: 1 2 3 4 5). */
const MAX_BOTONES = 5;

/**
 * Paginador para cualquier listado que devuelva PageResponse<T> (Figma: "Paginación").
 *
 * Uso en un listado:
 *   <app-paginador [pagina]="tests()" etiqueta="tests" (cambioPagina)="cargar($event)" />
 *
 * OJO con la numeración: la API cuenta las páginas desde 0 (`page=0` es la primera).
 * El paginador muestra 1, 2, 3... pero lo que EMITE es el número de la API (base 0),
 * así que se puede pasar tal cual a `?page=`.
 */
@Component({
  selector: 'app-paginador',
  imports: [LucideChevronLeft, LucideChevronRight],
  templateUrl: './paginador.html',
  styleUrl: './paginador.scss',
})
export class Paginador {
  /** La respuesta paginada de la API. Solo se usan sus datos de paginación, no `content`. */
  readonly pagina = input.required<PageResponse<unknown>>();

  /** Texto del final de "Mostrando 1–10 de 48 ___" (por ejemplo "tests" o "usuarios"). */
  readonly etiqueta = input('resultados');

  /** Página elegida por el usuario, en base 0 (lista para ?page=). */
  readonly cambioPagina = output<number>();

  /** Posición del primer elemento de la página (base 1): página 2 de 10 en 10 -> 11. */
  readonly desde = computed(() => {
    const p = this.pagina();
    return p.totalElements === 0 ? 0 : p.page * p.size + 1;
  });

  /** Posición del último elemento de la página: la última puede venir incompleta. */
  readonly hasta = computed(() => {
    const p = this.pagina();
    return p.page * p.size + p.content.length;
  });

  /**
   * Números de página que se ven (base 0), como mucho MAX_BOTONES, con la actual
   * lo más centrada posible. Ej.: 10 páginas y estás en la 6 (índice 5) -> [3, 4, 5, 6, 7].
   */
  readonly numeros = computed(() => {
    const { page, totalPages } = this.pagina();
    const cuantos = Math.min(MAX_BOTONES, totalPages);
    // Empieza 2 antes de la actual, pero sin salirse por el principio ni por el final.
    const inicio = Math.max(0, Math.min(page - Math.floor(MAX_BOTONES / 2), totalPages - cuantos));
    return Array.from({ length: cuantos }, (_, i) => inicio + i);
  });

  /** Emite la página elegida si es válida y distinta de la actual. */
  ir(pagina: number): void {
    const { page, totalPages } = this.pagina();
    if (pagina < 0 || pagina >= totalPages || pagina === page) {
      return;
    }
    this.cambioPagina.emit(pagina);
  }
}
