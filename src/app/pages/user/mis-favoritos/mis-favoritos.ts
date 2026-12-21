import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideCircleHelp, LucideClock } from '@lucide/angular';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { FavoritoResponse, PageResponse } from '../../../core/models';
import { Favoritos } from '../../../core/services/favoritos';
import { BotonFavorito } from '../../../shared/boton-favorito/boton-favorito';
import { Paginador } from '../../../shared/paginador/paginador';

/** U11: mis tests favoritos, con el corazón para quitarlos. */
@Component({
  selector: 'app-mis-favoritos',
  imports: [RouterLink, DatePipe, BotonFavorito, Paginador, LucideCircleHelp, LucideClock],
  templateUrl: './mis-favoritos.html',
  styleUrl: './mis-favoritos.scss',
})
export class MisFavoritos implements OnInit {
  private readonly favoritos = inject(Favoritos);
  private readonly avisos = inject(Avisos);

  /** Lo que devuelve el back. null hasta que llega la primera respuesta. */
  readonly pagina = signal<PageResponse<FavoritoResponse> | null>(null);

  ngOnInit(): void {
    this.cargar(0);
  }

  cargar(numeroPagina: number): void {
    this.favoritos.listar(numeroPagina).subscribe({
      next: (respuesta) => this.pagina.set(respuesta),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  /**
   * El corazón ya ha llamado a la API: aquí solo recargamos para que desaparezca.
   * Si era el último de su página, volvemos a la anterior para no dejarla vacía.
   */
  alQuitar(): void {
    const p = this.pagina();
    if (!p) {
      return;
    }
    const pagina = p.content.length === 1 && p.page > 0 ? p.page - 1 : p.page;
    this.cargar(pagina);
    this.avisos.mostrar('Test quitado de favoritos', 'exito');
  }
}
