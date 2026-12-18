import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { EtiquetaResponse, PageResponse, TestResumenResponse } from '../../../core/models';
import { Tests } from '../../../core/services/tests';
import { ConfirmarBorrado } from '../../../shared/confirmar-borrado/confirmar-borrado';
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
  private readonly confirmar = inject(ConfirmarBorrado);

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

  /** A5: pide confirmación y, si dice que sí, lo borra y recarga la página actual. */
  borrar(test: TestResumenResponse): void {
    this.confirmar
      .abrir({
        titulo: `¿Eliminar el test «${test.nombre}»?`,
        mensaje: 'Las preguntas seguirán en el banco. Esta acción no se puede deshacer.',
      })
      .subscribe((confirmado) => {
        if (!confirmado) {
          return;
        }
        this.tests.borrar(test.id).subscribe({
          next: () => {
            this.avisos.mostrar('Test eliminado', 'exito');
            // Si era el último de su página, volvemos a la anterior para no dejarla vacía
            const p = this.pagina();
            const pagina = p && p.content.length === 1 && p.page > 0 ? p.page - 1 : (p?.page ?? 0);
            this.cargar(pagina);
          },
          // Aquí llega el 409 si alguien ya lo ha hecho
          error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
        });
      });
  }
}
