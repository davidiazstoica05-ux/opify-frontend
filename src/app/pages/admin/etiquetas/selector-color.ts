import { CdkMenu, CdkMenuItemRadio, CdkMenuTrigger } from '@angular/cdk/menu';
import { Component, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { LucideCheck, LucideChevronDown } from '@lucide/angular';
import { ColorEtiqueta } from '../../../core/models';

/** Desplegable de colores de etiqueta: un <select> nativo no deja pintar sus opciones. */
@Component({
  selector: 'app-selector-color',
  imports: [CdkMenu, CdkMenuItemRadio, CdkMenuTrigger, LucideCheck, LucideChevronDown],
  templateUrl: './selector-color.html',
  styleUrl: './selector-color.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: SelectorColor, multi: true }],
})
export class SelectorColor implements ControlValueAccessor {
  /** id del botón, para enlazarlo con su <label>. */
  readonly idBoton = input.required<string>();

  readonly colores: ColorEtiqueta[] = ['VERDE', 'AZUL', 'TURQUESA', 'GRIS', 'NARANJA', 'ROJO'];
  readonly color = signal<ColorEtiqueta>('AZUL');
  readonly deshabilitado = signal(false);

  private cambiar: (color: ColorEtiqueta) => void = () => {};
  tocar: () => void = () => {};

  elegir(color: ColorEtiqueta): void {
    this.color.set(color);
    this.cambiar(color);
  }

  writeValue(color: ColorEtiqueta): void {
    this.color.set(color);
  }

  registerOnChange(fn: (color: ColorEtiqueta) => void): void {
    this.cambiar = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.tocar = fn;
  }

  setDisabledState(deshabilitado: boolean): void {
    this.deshabilitado.set(deshabilitado);
  }
}
