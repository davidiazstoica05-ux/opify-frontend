import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ErrorCampo } from '../../shared/error-campo/error-campo';
import { aplicarErroresDeCampo, esProblemDetail, mensajeDeError } from './problem-details';

/** Un 400 de validación tal y como lo manda el GlobalExceptionHandler del back. */
const error400 = new HttpErrorResponse({
  status: 400,
  error: {
    type: 'https://opify.dam/errores/validacion',
    title: 'Datos no válidos',
    status: 400,
    detail: 'Hay campos con errores de validación',
    errores: [
      { campo: 'email', mensaje: 'Ya existe un usuario con ese email' },
      { campo: 'noExiste', mensaje: 'campo que el formulario no tiene' },
    ],
  },
});

describe('problem-details', () => {
  it('esProblemDetail reconoce la forma de la API', () => {
    expect(esProblemDetail(error400.error)).toBe(true);
    expect(esProblemDetail({ message: 'otra cosa' })).toBe(false);
    expect(esProblemDetail(null)).toBe(false);
  });

  it('mensajeDeError: API apagada, Problem Details y otros', () => {
    expect(mensajeDeError(new HttpErrorResponse({ status: 0 }))).toContain('No se puede conectar');
    expect(
      mensajeDeError(
        new HttpErrorResponse({
          status: 404,
          error: {
            title: 'Entidad no encontrada',
            status: 404,
            detail: 'No existe test con id 999',
          },
        }),
      ),
    ).toBe('No existe test con id 999');
    expect(mensajeDeError(new HttpErrorResponse({ status: 500, statusText: 'Server Error' }))).toBe(
      'Error 500: Server Error.',
    );
  });

  it('aplicarErroresDeCampo pone el error "servidor" y marca el campo como tocado', () => {
    const form = new FormGroup({ email: new FormControl('a@a.es') });

    expect(aplicarErroresDeCampo(form, error400)).toBe(true);
    expect(form.controls.email.errors).toEqual({ servidor: 'Ya existe un usuario con ese email' });
    expect(form.controls.email.touched).toBe(true);
  });

  it('aplicarErroresDeCampo devuelve false si no es un 400 con errores de campo', () => {
    const form = new FormGroup({ email: new FormControl('') });
    expect(aplicarErroresDeCampo(form, new HttpErrorResponse({ status: 409, error: {} }))).toBe(
      false,
    );
    expect(aplicarErroresDeCampo(form, new Error('x'))).toBe(false);
  });
});

@Component({
  imports: [ReactiveFormsModule, ErrorCampo],
  template: `
    <form [formGroup]="form">
      <input formControlName="email" />
      <app-error-campo [control]="form.controls.email" />
    </form>
  `,
})
class FormularioDePrueba {
  form = new FormGroup({ email: new FormControl('', Validators.required) });
}

describe('ErrorCampo', () => {
  it('pinta el error del back y desaparece al escribir', async () => {
    const fixture = TestBed.createComponent(FormularioDePrueba);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const form = fixture.componentInstance.form;

    // Sin tocar: no se ve nada aunque sea "required"
    expect(el.querySelector('.error-campo')).toBeNull();

    form.controls.email.setValue('a@a.es');
    aplicarErroresDeCampo(form, error400);
    await fixture.whenStable();
    expect(el.querySelector('.error-campo')?.textContent).toBe(
      'Ya existe un usuario con ese email',
    );

    // El usuario corrige el campo: los validadores se recalculan y el error del back se va
    form.controls.email.setValue('otro@a.es');
    await fixture.whenStable();
    expect(el.querySelector('.error-campo')).toBeNull();

    // Si lo vacía, sale el de "required"
    form.controls.email.setValue('');
    await fixture.whenStable();
    expect(el.querySelector('.error-campo')?.textContent).toBe('Este campo es obligatorio.');
  });
});
