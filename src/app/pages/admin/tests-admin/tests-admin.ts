import { DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideChevronDown,
  LucideEye,
  LucidePencil,
  LucidePlus,
  LucideSearch,
  LucideTrash2,
} from '@lucide/angular';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { EtiquetaResponse, PageResponse, TestResumenResponse } from '../../../core/models';
import { Tests } from '../../../core/services/tests';
import { ConfirmarBorrado } from '../../../shared/confirmar-borrado/confirmar-borrado';
import { Paginador } from '../../../shared/paginador/paginador';

/** Opciones del desplegable "Ordenar" (valor = parámetro sort del back). */
const ORDENES = [
  { valor: 'fechaCreacion,desc', texto: 'Recientes' },
  { valor: 'fechaCreacion,asc', texto: 'Antiguos' },
  { valor: 'nombre,asc', texto: 'Nombre (A-Z)' },
  { valor: 'nombre,desc', texto: 'Nombre (Z-A)' },
];

/** A2: todos los tests, también los no publicados (el back se los da al ADMIN). Figma: "A2 · Tests". */
@Component({
  selector: 'app-tests-admin',
  imports: [
    RouterLink,
    DatePipe,
    Paginador,
    LucideChevronDown,
    LucideEye,
    LucidePencil,
    LucidePlus,
    LucideSearch,
    LucideTrash2,
  ],
  templateUrl: './tests-admin.html',
  styleUrl: './tests-admin.scss',
})
export class TestsAdmin implements OnInit, OnDestroy {
  private readonly tests = inject(Tests);
  private readonly avisos = inject(Avisos);
  private readonly confirmar = inject(ConfirmarBorrado);

  readonly ordenes = ORDENES;

  /** Lo que devuelve el back. null hasta que llega la primera respuesta. */
  readonly pagina = signal<PageResponse<TestResumenResponse> | null>(null);
  readonly etiquetas = signal<EtiquetaResponse[]>([]);

  /** Filtros activos: se mantienen al cambiar de página. */
  private texto = '';
  private etiquetaId: number | null = null;
  private publicado: boolean | null = null;
  private orden = ORDENES[0].valor;

  /** El buscador filtra mientras se escribe, esperando a que se pare 300 ms. */
  private esperaBusqueda?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.tests.etiquetas().subscribe({
      next: (lista) => this.etiquetas.set(lista),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
    this.cargar(0);
  }

  ngOnDestroy(): void {
    clearTimeout(this.esperaBusqueda);
  }

  cargar(numeroPagina: number): void {
    this.tests
      .findAll({
        q: this.texto,
        etiqueta: this.etiquetaId,
        publicado: this.publicado,
        sort: this.orden,
        page: numeroPagina,
      })
      .subscribe({
        next: (respuesta) => this.pagina.set(respuesta),
        error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
      });
  }

  buscar(texto: string): void {
    clearTimeout(this.esperaBusqueda);
    this.esperaBusqueda = setTimeout(() => {
      this.texto = texto.trim();
      this.cargar(0);
    }, 300);
  }

  /** Los <select> dan el valor como texto; "" es "Todas" / "Todos". */
  filtrarPorEtiqueta(valor: string): void {
    this.etiquetaId = valor ? Number(valor) : null;
    this.cargar(0);
  }

  filtrarPorEstado(valor: string): void {
    this.publicado = valor === '' ? null : valor === 'true';
    this.cargar(0);
  }

  ordenar(valor: string): void {
    this.orden = valor;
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
