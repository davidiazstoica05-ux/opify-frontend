import { Component, inject, input, model, signal } from '@angular/core';
import { LucideHeart } from '@lucide/angular';
import { Avisos } from '../../core/errores/avisos';
import { mensajeDeError } from '../../core/errores/problem-details';
import { Favoritos } from '../../core/services/favoritos';

/**
 * Botón corazón para marcar o quitar un test de favoritos (U2, U3, U11).
 *
 * Uso:
 *   <app-boton-favorito [testId]="test.id" [(favorito)]="test.favorito" />
 *
 * Con [(favorito)] el padre se entera del cambio cuando la API responde bien.
 */
@Component({
  selector: 'app-boton-favorito',
  imports: [LucideHeart],
  templateUrl: './boton-favorito.html',
  styleUrl: './boton-favorito.scss',
})
export class BotonFavorito {
  private readonly favoritos = inject(Favoritos);
  private readonly avisos = inject(Avisos);

  readonly testId = input.required<number>();
  readonly favorito = model(false);

  /** Mientras espera a la API el botón se desactiva para no mandar dos peticiones. */
  readonly enviando = signal(false);

  alternar(): void {
    const nuevo = !this.favorito();
    const peticion = nuevo
      ? this.favoritos.marcar(this.testId())
      : this.favoritos.quitar(this.testId());

    this.enviando.set(true);
    peticion.subscribe({
      next: () => {
        this.favorito.set(nuevo);
        this.enviando.set(false);
      },
      error: (err) => {
        this.avisos.mostrar(mensajeDeError(err), 'error');
        this.enviando.set(false);
      },
    });
  }
}
