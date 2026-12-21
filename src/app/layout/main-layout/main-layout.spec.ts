import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';
import { MainLayout } from './main-layout';

async function crear() {
  const auth = {
    usuario: signal({ nombre: 'Lucía', apellidos: 'Martín Ruiz', email: 'lucia@correo.es' }),
    logout: vi.fn(),
  };
  TestBed.configureTestingModule({
    imports: [MainLayout],
    providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
  });
  const fixture = TestBed.createComponent(MainLayout);
  await fixture.whenStable();
  return { auth, el: fixture.nativeElement as HTMLElement };
}

describe('MainLayout', () => {
  it('pinta el nombre, el email y las iniciales del usuario de la sesión', async () => {
    const { el } = await crear();
    expect(el.querySelector('.sidebar__usuario-nombre')?.textContent).toBe('Lucía Martín Ruiz');
    expect(el.querySelector('.sidebar__usuario-email')?.textContent).toBe('lucia@correo.es');
    expect(el.querySelector('.sidebar__avatar')?.textContent).toBe('LM');
  });

  it('"Cerrar sesión" llama a logout', async () => {
    const { auth, el } = await crear();
    el.querySelector<HTMLButtonElement>('.sidebar__salir')!.click();
    expect(auth.logout).toHaveBeenCalled();
  });
});
