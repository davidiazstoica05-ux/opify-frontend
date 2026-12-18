import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { UsuarioResponse } from '../../../core/models';
import { Usuarios } from '../../../core/services/usuarios';
import { ConfirmarBorrado } from '../../../shared/confirmar-borrado/confirmar-borrado';

/** A15: ficha de un usuario. A17 (borrar) también se puede abrir desde aquí. */
@Component({
  selector: 'app-detalle-usuario',
  imports: [RouterLink, DatePipe],
  templateUrl: './detalle-usuario.html',
  styleUrl: './detalle-usuario.scss',
})
export class DetalleUsuario implements OnInit {
  private readonly usuarios = inject(Usuarios);
  private readonly avisos = inject(Avisos);
  private readonly confirmar = inject(ConfirmarBorrado);
  private readonly router = inject(Router);

  /** El :id de la ruta /admin/usuarios/:id (withComponentInputBinding). */
  readonly id = input.required<string>();

  readonly usuario = signal<UsuarioResponse | null>(null);

  ngOnInit(): void {
    this.usuarios.obtener(Number(this.id())).subscribe({
      next: (u) => this.usuario.set(u),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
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