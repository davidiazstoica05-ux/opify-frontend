import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TemaResponse } from '../models';

/** El temario: es fijo y lo define el back. */
@Injectable({ providedIn: 'root' })
export class Temas {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/temas`;

  listar(): Observable<TemaResponse[]> {
    return this.http.get<TemaResponse[]>(this.url);
  }
}
