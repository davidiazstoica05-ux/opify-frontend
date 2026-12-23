import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { Temas } from './temas';

describe('Temas', () => {
  it('pide el temario con GET /temas', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);

    TestBed.inject(Temas).listar().subscribe();

    expect(http.expectOne(`${environment.apiUrl}/temas`).request.method).toBe('GET');
    http.verify();
  });
});
