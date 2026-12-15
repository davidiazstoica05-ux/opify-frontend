import { TestBed } from '@angular/core/testing';
import { PageResponse } from '../../core/models';
import { Paginador } from './paginador';

/** Crea un PageResponse falso: `elementosEnPagina` elementos en la página `page`. */
function pagina(page: number, size: number, totalElements: number): PageResponse<unknown> {
  const totalPages = Math.ceil(totalElements / size);
  const elementosEnPagina = Math.max(0, Math.min(size, totalElements - page * size));
  return {
    content: Array.from({ length: elementosEnPagina }),
    page,
    size,
    totalElements,
    totalPages,
    first: page === 0,
    last: page >= totalPages - 1,
  };
}

async function crear(p: PageResponse<unknown>) {
  TestBed.configureTestingModule({ imports: [Paginador] });
  const fixture = TestBed.createComponent(Paginador);
  fixture.componentRef.setInput('pagina', p);
  await fixture.whenStable();
  return fixture;
}

describe('Paginador', () => {
  it('calcula el rango "Mostrando X–Y" en base 1', async () => {
    const { componentInstance: c } = await crear(pagina(1, 10, 48)); // segunda página
    expect(c.desde()).toBe(11);
    expect(c.hasta()).toBe(20);
  });

  it('la última página puede venir incompleta', async () => {
    const { componentInstance: c } = await crear(pagina(4, 10, 48)); // 41–48
    expect(c.desde()).toBe(41);
    expect(c.hasta()).toBe(48);
  });

  it('muestra como mucho 5 números con la página actual centrada', async () => {
    const { componentInstance: c } = await crear(pagina(5, 10, 100)); // 10 páginas, estás en la 6ª
    expect(c.numeros()).toEqual([3, 4, 5, 6, 7]);
  });

  it('no se sale por los extremos', async () => {
    expect((await crear(pagina(0, 10, 100))).componentInstance.numeros()).toEqual([0, 1, 2, 3, 4]);
    TestBed.resetTestingModule();
    expect((await crear(pagina(9, 10, 100))).componentInstance.numeros()).toEqual([5, 6, 7, 8, 9]);
    TestBed.resetTestingModule();
    expect((await crear(pagina(0, 10, 25))).componentInstance.numeros()).toEqual([0, 1, 2]);
  });

  it('emite la página en base 0 y no emite si no cambia o se sale', async () => {
    const { componentInstance: c } = await crear(pagina(0, 10, 48));
    const emitidas: number[] = [];
    c.cambioPagina.subscribe((n) => emitidas.push(n));

    c.ir(2);
    c.ir(0); // la actual
    c.ir(-1); // antes de la primera
    c.ir(5); // solo hay 5 páginas (0..4)

    expect(emitidas).toEqual([2]);
  });

  it('con 0 resultados dice "No hay ..." y no pinta botones', async () => {
    const fixture = await crear(pagina(0, 10, 0));
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('No hay resultados');
    expect(el.querySelector('button')).toBeNull();
  });

  it('marca la página actual y desactiva "anterior" en la primera', async () => {
    const fixture = await crear(pagina(0, 10, 48));
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[aria-current="page"]')?.textContent?.trim()).toBe('1');
    expect(el.querySelector<HTMLButtonElement>('[aria-label="Página anterior"]')?.disabled).toBe(
      true,
    );
  });
});
