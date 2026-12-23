import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { RealizacionDetalleResponse } from '../../../core/models';
import { Realizaciones } from '../../../core/services/realizaciones';

/** U5: nota y corrección de un test hecho. */
@Component({
  selector: 'app-resultado',
  imports: [RouterLink, DecimalPipe],
  templateUrl: './resultado.html',
  styleUrl: './resultado.scss',
})
export class Resultado implements OnInit {
  private readonly realizaciones = inject(Realizaciones);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly avisos = inject(Avisos);

  /** El admin llega desde la ficha de un usuario, y no tiene catálogo. */
  readonly esAdmin = this.router.url.startsWith('/admin');

  // La corrección que devuelve el back (llega más tarde, por eso es signal).
  readonly resultado = signal<RealizacionDetalleResponse | null>(null);

  // Al entrar: lee el id de la URL y pide la corrección.
  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.realizaciones.obtener(id).subscribe({
      next: (r) => this.resultado.set(r),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }
}
