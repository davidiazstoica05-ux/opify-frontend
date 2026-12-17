import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AccesoLayout } from './acceso-layout';

describe('AccesoLayout', () => {
  it('pinta el panel de la marca y deja sitio al formulario', async () => {
    TestBed.configureTestingModule({ imports: [AccesoLayout], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(AccesoLayout);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('.marca__titular')?.textContent).toContain('Prepara tus oposiciones');
    expect(el.querySelectorAll('.marca__ventaja').length).toBe(3);
    expect(el.querySelector('.formulario router-outlet')).not.toBeNull();
  });
});
