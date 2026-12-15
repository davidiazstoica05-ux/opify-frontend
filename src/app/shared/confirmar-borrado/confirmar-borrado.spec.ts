import { TestBed } from '@angular/core/testing';
import { ConfirmarBorrado } from './confirmar-borrado';

/** El CDK pinta el diálogo en un contenedor al final del <body>, no dentro de un componente. */
function boton(texto: string): HTMLButtonElement {
  const botones = Array.from(
    document.querySelectorAll<HTMLButtonElement>('.cdk-overlay-container button'),
  );
  const encontrado = botones.find((b) => b.textContent?.trim() === texto);
  if (!encontrado) {
    throw new Error(`No hay botón "${texto}" en el diálogo`);
  }
  return encontrado;
}

describe('ConfirmarBorrado', () => {
  let servicio: ConfirmarBorrado;

  beforeEach(() => {
    servicio = TestBed.inject(ConfirmarBorrado);
  });

  it('pinta título, mensaje y texto del botón', () => {
    servicio
      .abrir({ titulo: '¿Eliminar X?', mensaje: 'No se puede deshacer.', textoConfirmar: 'Borrar' })
      .subscribe();
    TestBed.tick();

    const overlay = document.querySelector('.cdk-overlay-container')!;
    expect(overlay.textContent).toContain('¿Eliminar X?');
    expect(overlay.textContent).toContain('No se puede deshacer.');
    boton('Borrar').click();
  });

  it('emite true al pulsar "Sí, eliminar"', () => {
    const resultados: boolean[] = [];
    servicio.abrir({ titulo: 't', mensaje: 'm' }).subscribe((r) => resultados.push(r));
    TestBed.tick();

    boton('Sí, eliminar').click();
    expect(resultados).toEqual([true]);
  });

  it('emite false al pulsar "Cancelar"', () => {
    const resultados: boolean[] = [];
    servicio.abrir({ titulo: 't', mensaje: 'm' }).subscribe((r) => resultados.push(r));
    TestBed.tick();

    boton('Cancelar').click();
    expect(resultados).toEqual([false]);
  });
});
