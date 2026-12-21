import { Injectable, signal } from '@angular/core';

export type TipoAviso = 'error' | 'exito' | 'info';

export interface Aviso {
  texto: string;
  tipo: TipoAviso;
}

/**
 * Avisos generales arriba a la derecha (los pinta <app-aviso>, montado una vez en app.html).
 *
 *   private readonly avisos = inject(Avisos);
 *   this.avisos.mostrar('Test guardado', 'exito');
 *   this.avisos.mostrar(mensajeDeError(err), 'error');
 *
 * Solo hay un aviso a la vez: uno nuevo sustituye al anterior.
 */
@Injectable({ providedIn: 'root' })
export class Avisos {
  private readonly _actual = signal<Aviso | null>(null);
  /** El aviso visible (o null). Solo lectura: se cambia con mostrar() y cerrar(). */
  readonly actual = this._actual.asReadonly();

  private temporizador?: ReturnType<typeof setTimeout>;

  /** Muestra un aviso que se cierra solo a los `duracionMs` (0 = no se cierra solo). */
  mostrar(texto: string, tipo: TipoAviso = 'info', duracionMs = 5000): void {
    clearTimeout(this.temporizador);
    this._actual.set({ texto, tipo });
    if (duracionMs > 0) {
      this.temporizador = setTimeout(() => this.cerrar(), duracionMs);
    }
  }

  cerrar(): void {
    clearTimeout(this.temporizador);
    this._actual.set(null);
  }
}
