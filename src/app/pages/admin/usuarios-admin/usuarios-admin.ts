import { DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideChevronDown,
  LucideEye,
  LucidePencil,
  LucidePlus,
  LucideSearch,
  LucideTrash,
} from '@lucide/angular';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { PageResponse, Rol, UsuarioResponse } from '../../../core/models';
import { Usuarios } from '../../../core/services/usuarios';
import { ConfirmarBorrado } from '../../../shared/confirmar-borrado/confirmar-borrado';
import { Paginador } from '../../../shared/paginador/paginador';

/** A14: usuarios, con búsqueda y filtro por rol. A17 (borrar) se abre desde aquí. */
@Component({
  selector: 'app-usuarios-admin',
  imports: [
    RouterLink,
    DatePipe,
    Paginador,
    LucideChevronDown,
    LucideEye,
    LucidePencil,
    LucidePlus,
    LucideSearch,
    LucideTrash,
  ],
  templateUrl: './usuarios-admin.html',
  styleUrl: './usuarios-admin.scss',
})
export class UsuariosAdmin implements OnInit, OnDestroy {
  private readonly usuarios = inject(Usuarios);
  private readonly avisos = inject(Avisos);
  private readonly confirmar = inject(ConfirmarBorrado);

  readonly pagina = signal<PageResponse<UsuarioResponse> | null>(null);

  private texto = '';
  private rol: Rol | null = null;
  private esperaBusqueda?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.cargar(0);
  }

  ngOnDestroy(): void {
    clearTimeout(this.esperaBusqueda);
  }

  cargar(numeroPagina: number): void {
    this.usuarios.listar(numeroPagina, this.texto, this.rol).subscribe({
      next: (respuesta) => this.pagina.set(respuesta),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  /** Filtra mientras se escribe, esperando a que se pare 300 ms. */
  buscar(texto: string): void {
    clearTimeout(this.esperaBusqueda);
    this.esperaBusqueda = setTimeout(() => {
      this.texto = texto.trim();
      this.cargar(0);
    }, 300);
  }

  filtrarPorRol(valor: string): void {
    this.rol = valor ? (valor as Rol) : null;
    this.cargar(0);
  }

  /** "Ana García" -> "AG", para el avatar. */
  iniciales(u: UsuarioResponse): string {
    return `${u.nombre.charAt(0)}${u.apellidos?.charAt(0) ?? ''}`.toUpperCase();
  }

  /** A17: diálogo de confirmación y borrado. */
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
            const p = this.pagina();
            const pagina = p && p.content.length === 1 && p.page > 0 ? p.page - 1 : (p?.page ?? 0);
            this.cargar(pagina);
          },
          // 409: es uno mismo o tiene realizaciones (entonces, desactivarlo)
          error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
        });
      });
  }
}