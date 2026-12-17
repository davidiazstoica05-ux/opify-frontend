import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { Perfil } from './perfil';

describe('Perfil', () => {
  let service: Perfil;
  let http: HttpTestingController;
  const url = `${environment.apiUrl}/auth`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Perfil);
    http = TestBed.inject(HttpTestingController);
  });

  // Falla si queda alguna petición sin comprobar
  afterEach(() => http.verify());

  it('obtener hace GET a /auth/me', () => {
    service.obtener().subscribe();

    const req = http.expectOne(`${url}/me`);
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('editar hace PUT a /auth/me con los datos', () => {
    const datos = { nombre: 'Lucía', apellidos: 'Martín', email: 'lucia@correo.es' };
    service.editar(datos).subscribe();

    const req = http.expectOne(`${url}/me`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(datos);
    req.flush({});
  });

  it('cambiarPassword hace PUT a /auth/password con las contraseñas', () => {
    const datos = {
      oldPassword: 'user1234',
      newPassword: 'nueva1234',
      verifyNewPassword: 'nueva1234',
    };
    service.cambiarPassword(datos).subscribe();

    const req = http.expectOne(`${url}/password`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(datos);
    req.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('darseDeBaja hace DELETE a /auth/me', () => {
    service.darseDeBaja().subscribe();

    const req = http.expectOne(`${url}/me`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });
  });
});
