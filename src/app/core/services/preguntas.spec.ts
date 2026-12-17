import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Preguntas } from './preguntas';

describe('Preguntas', () => {
  let service: Preguntas;

  beforeEach(() => {
    // El servicio usa HttpClient: sin este provider, TestBed no puede crearlo
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    service = TestBed.inject(Preguntas);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
