import { Component, inject } from '@angular/core';
import { LucideX } from '@lucide/angular';
import { Avisos } from '../../core/errores/avisos';

/**
 * Pinta el aviso actual del servicio Avisos arriba a la derecha.
 * Se monta UNA sola vez en app.html: no lo pongáis en vuestras pantallas,
 * usad inject(Avisos).mostrar(...).
 */
@Component({
  selector: 'app-aviso',
  imports: [LucideX],
  templateUrl: './aviso.html',
  styleUrl: './aviso.scss',
})
export class AvisoGlobal {
  protected readonly avisos = inject(Avisos);
}
