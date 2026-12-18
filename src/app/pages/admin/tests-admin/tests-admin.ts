import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { EtiquetaResponse, PageResponse, TestResumenResponse } from '../../../core/models';
import { Tests } from '../../../core/services/tests';
import { Paginador } from '../../../shared/paginador/paginador';

/** A2: todos los tests, también los no publicados (el back se los da al ADMIN). */
@Component({
  selector: 'app-tests-admin',
  imports: [RouterLink, Paginador],
  templateUrl: './tests-admin.html',
  styleUrl: './tests-admin.scss',
})
export class TestsAdmin implements OnInit {
  private readonly tests = inject(Tests);
  private readonly avisos = inject(Avisos);

  /** Lo que devuelve el back. null hasta que llega la primera respuesta. */
  readonly pagina = signal<PageResponse<TestResumenResponse> | null>(null);
  readonly etiquetas = signal<EtiquetaResponse[]>([]);

  /** Filtros activos: se mantienen al cambiar de página. */
  private texto = '';
  private etiquetaId: number | null = null;

  ngOnInit(): void {
    this.tests.etiquetas().subscribe({
      next: (lista) => this.etiquetas.set(lista),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
    this.cargar(0);
  }

  cargar(numeroPagina: number): void {
    this.tests.findAll({ q: this.texto, etiqueta: this.etiquetaId, page: numeroPagina }).subscribe({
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
    this.cargar(0);
  }
}
