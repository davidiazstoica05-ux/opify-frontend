import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { Favoritos } from '../../core/services/favoritos';
import { BotonFavorito } from './boton-favorito';

describe('BotonFavorito', () => {
  const favoritos = {
    marcar: vi.fn(() => of(undefined)),
    quitar: vi.fn(() => of(undefined)),
  };

  function crear(favorito: boolean) {
    TestBed.configureTestingModule({
      imports: [BotonFavorito],
      providers: [{ provide: Favoritos, useValue: favoritos }],
    });
    const fixture = TestBed.createComponent(BotonFavorito);
    fixture.componentRef.setInput('testId', 7);
    fixture.componentRef.setInput('favorito', favorito);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => vi.clearAllMocks());

  it('marca el test si no era favorito', () => {
    const fixture = crear(false);
    fixture.nativeElement.querySelector('button').click();
    expect(favoritos.marcar).toHaveBeenCalledWith(7);
    expect(fixture.componentInstance.favorito()).toBe(true);
  });

  it('lo quita si ya era favorito', () => {
    const fixture = crear(true);
    fixture.nativeElement.querySelector('button').click();
    expect(favoritos.quitar).toHaveBeenCalledWith(7);
    expect(fixture.componentInstance.favorito()).toBe(false);
  });

  it('si la API falla, no cambia el estado', () => {
    favoritos.marcar.mockReturnValueOnce(throwError(() => new Error('fallo')));
    const fixture = crear(false);
    fixture.nativeElement.querySelector('button').click();
    expect(fixture.componentInstance.favorito()).toBe(false);
    expect(fixture.componentInstance.enviando()).toBe(false);
  });
});
