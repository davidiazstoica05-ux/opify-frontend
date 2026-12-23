# Guía paso a paso · HU-07 (front) · Historial de realizaciones

Guía para implementar **tú mismo, copiando y pegando poco a poco**, la parte de front de la HU-07 en `opify-frontend`. Cada paso termina con una **prueba** y un **commit**. Es la continuación de la guía del back: allí hiciste los endpoints; aquí haces las pantallas que los usan.

> **Verificación:** el código de esta guía lo he compilado (`ng build --configuration development`) y pasado con `npm test -- --watch=false` sobre el `develop` actual del front (20 tests en verde, 3 de ellos los tuyos) y con Prettier. Lo que **no** he podido hacer es abrirlo en un navegador ni ver el Figma, así que el aspecto final hay que contrastarlo con tus capturas.

---

## 0 · Estado de Git (comprobado el 16/12/2026)

He clonado los dos repos y mirado ramas y commits. **No hay nada que te bloquee para completar la HU-07.**

| Qué miro | Resultado | ¿Te afecta? |
|---|---|---|
| Back `develop` | Tiene HU-01 (`UsuarioActual`) y el `GET /preguntas` de HU-10 (`9b4a26e`) | No. Mi parche de HU-07 **aplica limpio** sobre este `develop` |
| Front `develop` | Tiene HU-01 (layout, paginador, diálogo de borrado, avisos, errores) y el front de HU-10 (`17dd61a`) | **Es lo que reutilizas.** Ya está todo lo que necesitas |
| Rama de HU-07 en los remotos | **No existe** en ninguno de los dos repos | Normal: la creas tú (Partes 1 y 2) |
| HU-02 (login JWT) | Ramas `feature/HU-02-login-jwt` en back y front, **sin mergear** | No bloquea. Los guards siguen dejando pasar y el usuario actual es `user`. Se verá al integrar |
| HU-06 (realizar test) | Rama de back `feature/9-realizar-test`, sin mergear | No bloquea. Sus rutas (`POST …/finalizar`, `GET /realizaciones/{id}`) **no chocan** con las tuyas |
| HU-04 (catálogo) | Ramas en back y front, sin mergear | No bloquea. El filtro del admin lo hago por id para no depender de su `TestService` |

**Lo que sí tienes que tener en cuenta:**

1. **Tu back de HU-07 aún no está en `develop`.** Para ver datos reales en el front, arranca el back **desde tu rama** `feature/HU-07-historial-realizaciones` (Paso 0).
2. **Sin tu back, el front dará error** (404) en U6 y A12: es normal.
3. **U5 «Ver resultado»** enlaza a `/app/realizaciones/:id`, que hoy carga la página *Pendiente* hasta que se mergee HU-06. El enlace ya queda bien puesto.
4. **No he podido listar las Pull Requests** (la API de GitHub me dio límite de peticiones), así que lo anterior sale de ramas y commits. Revisa la pestaña *Pull requests* por si alguien tiene algo abierto que toque `app.routes.ts`.
5. **Issues:** AGENTS.md dice que cada HU tiene una issue en cada repo con el mismo número. No he podido verlas: necesitas el número de la issue de HU-07 **del repo front** para el `Closes #<n>`.

---

## 1 · Qué vas a construir

| Pantalla | Ruta | Qué hace |
|---|---|---|
| **U6** Mis realizaciones (+ **U7**, diálogo de borrado) | `/app/realizaciones` | Tabla paginada de tus realizaciones. «Ver resultado» (solo finalizadas) y «Eliminar» con confirmación |
| **A12** Realizaciones del admin (+ **A13**, diálogo de borrado) | `/admin/realizaciones` | Tabla paginada de todas, con filtros opcionales por id de usuario y de test, y «Eliminar» con confirmación |

**Ficheros que vas a tocar:**

```
src/app/
├── app.routes.ts                                   (EDITAR: solo 2 loadComponent)
├── core/services/
│   ├── historial-realizaciones.ts                  (NUEVO)
│   └── historial-realizaciones.spec.ts             (NUEVO)
└── pages/
    ├── user/mis-realizaciones/                     (NUEVA carpeta)
    │   ├── mis-realizaciones.ts / .html / .scss
    └── admin/realizaciones-admin/                  (NUEVA carpeta)
        └── realizaciones-admin.ts / .html / .scss
```

**No tocas:** `core/models` (los DTOs no cambian: `RealizacionResumenResponse` y `PageResponse` ya existen), `shared/*`, `layout/*`, guards ni interceptor, ni nada de otras HU.

**Piezas de HU-01 que reutilizas** (ya están en `develop`):

| Pieza | Uso en tu HU |
|---|---|
| `<app-paginador>` | Paginación de las dos tablas |
| `ConfirmarBorrado` | Diálogos U7 y A13 |
| `Avisos` y `mensajeDeError` | Avisos de éxito y de error de la API |
| Clases `.btn .btn--peligro .btn--fantasma .btn--secundario`, `.badge--verde/naranja`, `.campo` | Estilos, sin escribir nada propio |

---

## Parte 0 · Antes de empezar

1. **Node y npm** instalados (`node -v`; el proyecto usa Angular 22).
2. Una terminal en la carpeta `opify-frontend`.
3. El **back de HU-07 ya hecho** (guía anterior), con su rama en tu máquina.

---

## Parte 1 · Git: crear la rama del front

```bash
git fetch origin
git switch develop
git pull origin develop
git switch -c feature/HU-07-historial-realizaciones
git branch --show-current      # debe decir: feature/HU-07-historial-realizaciones
```

Mismo nombre de rama que en el back: así se ve que son la misma HU. Las dependencias nuevas de HU-01 (`@angular/cdk`, `@lucide/angular`) requieren instalar de nuevo:

```bash
npm ci
```

Comprueba que tienes lo de HU-01 y HU-10:

```bash
ls src/app/shared                       # paginador, confirmar-borrado, error-campo, aviso
ls src/app/pages/admin                  # banco-preguntas, ... (la pantalla de ejemplo)
```

---

## Parte 2 · Implementación paso a paso

### Paso 0 · Arrancar el back (desde tu rama) y el front

**Terminal 1 · back** (en la carpeta `opify-backend`):

```bash
git switch feature/HU-07-historial-realizaciones
./mvnw spring-boot:run        # Windows: .\mvnw.cmd spring-boot:run
```

Espera a `Started OpifyApplication`. Comprueba que ves **5 realizaciones** en el log del seed (si ves 1, mira la tabla de problemas de la guía del back).

**Terminal 2 · front** (en `opify-frontend`):

```bash
npm start
```

Abre <http://localhost:4200/app/realizaciones>. Debes ver la **página «Pendiente»** dentro del layout (menú lateral oscuro). Eso es lo normal antes de empezar: las rutas ya existen y aún cargan *Pendiente*. (Los guards dejan pasar a todo el mundo, no hace falta iniciar sesión.)

Deja las dos terminales abiertas. `ng serve` recarga solo al guardar.

---

### Paso 1 · Servicio `HistorialRealizaciones`

**Para qué:** centralizar las 3 llamadas a la API. Sigue el patrón del servicio de HU-10 (`core/services/preguntas.ts`). Va **separado** del servicio de «realizar test» (HU-06) para no pisaros al hacer merge.

**Fichero nuevo:** `src/app/core/services/historial-realizaciones.ts`

```ts
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse, RealizacionResumenResponse } from '../models';

/** Filtros opcionales del listado de realizaciones del admin (A12). null = sin filtrar. */
export interface FiltrosRealizaciones {
  usuarioId: number | null;
  testId: number | null;
}

/**
 * Llamadas a la API del historial de realizaciones (HU-07: U6, U7, A12 y A13).
 * Está separado del servicio de "realizar un test" (HU-06) para no pisarnos al hacer merge.
 */
@Injectable({ providedIn: 'root' })
export class HistorialRealizaciones {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/realizaciones`;

  /** U6: una página de MIS realizaciones (USER). El back las manda de más reciente a más antigua. */
  listarMias(page: number): Observable<PageResponse<RealizacionResumenResponse>> {
    const params = new HttpParams().set('page', page);
    return this.http.get<PageResponse<RealizacionResumenResponse>>(`${this.url}/mias`, { params });
  }

  /** A12: una página de las realizaciones de TODOS (ADMIN), con filtros opcionales. */
  listarTodas(
    page: number,
    filtros: FiltrosRealizaciones,
  ): Observable<PageResponse<RealizacionResumenResponse>> {
    let params = new HttpParams().set('page', page);
    // Los filtros vacíos no se mandan: así el back no filtra por ellos
    if (filtros.usuarioId !== null) {
      params = params.set('usuarioId', filtros.usuarioId);
    }
    if (filtros.testId !== null) {
      params = params.set('testId', filtros.testId);
    }
    return this.http.get<PageResponse<RealizacionResumenResponse>>(
      `${environment.apiUrl}/admin/realizaciones`,
      { params },
    );
  }

  /** U7 y A13. Da 204 sin cuerpo, 404 si no existe o 403 si es de otro usuario. */
  borrar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
```

> **Por qué solo mandamos los filtros con valor:** si `usuarioId` fuese `null` y lo mandáramos, la URL llevaría `?usuarioId=null` y el back daría 400. Con el `if`, un filtro vacío simplemente no viaja.

**Fichero nuevo (test):** `src/app/core/services/historial-realizaciones.spec.ts`

```ts
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { HistorialRealizaciones } from './historial-realizaciones';

describe('HistorialRealizaciones', () => {
  let service: HistorialRealizaciones;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(HistorialRealizaciones);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('listarMias pide /realizaciones/mias con la página', () => {
    service.listarMias(2).subscribe();

    const req = http.expectOne((r) => r.url === `${environment.apiUrl}/realizaciones/mias`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('page')).toBe('2');
    req.flush({});
  });

  it('listarTodas solo manda los filtros que tienen valor', () => {
    service.listarTodas(0, { usuarioId: 3, testId: null }).subscribe();

    const req = http.expectOne((r) => r.url === `${environment.apiUrl}/admin/realizaciones`);
    expect(req.request.params.get('usuarioId')).toBe('3');
    expect(req.request.params.has('testId')).toBe(false);
    req.flush({});
  });

  it('borrar hace DELETE a /realizaciones/{id}', () => {
    service.borrar(7).subscribe();

    const req = http.expectOne(`${environment.apiUrl}/realizaciones/7`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });
});
```

**Probar:**

```bash
npm test -- --watch=false
```

Debe terminar con `Tests 20 passed` (si has hecho HU-10 desde `develop`; si tu número es otro, lo importante es **0 fallos** y que aparezca `historial-realizaciones.spec.ts (3 tests)`).

**Commit:**

```bash
git add src/app/core/services/historial-realizaciones.ts src/app/core/services/historial-realizaciones.spec.ts
git commit -m "HU-07 front: servicio HistorialRealizaciones"
```

---

### Paso 2 · Pantalla U6 «Mis realizaciones» (y U7)

**Para qué:** el USER ve su historial y puede borrar. Estructura calcada de `banco-preguntas` de HU-10: un componente con una *signal* `pagina`, `cargar()` para pedir una página y `borrar()` que abre el diálogo.

Crea la carpeta `src/app/pages/user/mis-realizaciones/` con **tres ficheros**.

#### 2a · `mis-realizaciones.ts`

```ts
import { DecimalPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { PageResponse, RealizacionResumenResponse } from '../../../core/models';
import { HistorialRealizaciones } from '../../../core/services/historial-realizaciones';
import { ConfirmarBorrado } from '../../../shared/confirmar-borrado/confirmar-borrado';
import { Paginador } from '../../../shared/paginador/paginador';

/** U6: mis realizaciones (y U7, el diálogo de borrado). */
@Component({
  selector: 'app-mis-realizaciones',
  imports: [DatePipe, DecimalPipe, RouterLink, Paginador],
  templateUrl: './mis-realizaciones.html',
  styleUrl: './mis-realizaciones.scss',
})
export class MisRealizaciones implements OnInit {
  private readonly historial = inject(HistorialRealizaciones);
  private readonly avisos = inject(Avisos);
  private readonly confirmar = inject(ConfirmarBorrado);

  /** Lo que devuelve el back. null hasta que llega la primera respuesta. */
  readonly pagina = signal<PageResponse<RealizacionResumenResponse> | null>(null);

  ngOnInit(): void {
    this.cargar(0);
  }

  cargar(numeroPagina: number): void {
    this.historial.listarMias(numeroPagina).subscribe({
      next: (respuesta) => this.pagina.set(respuesta),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  borrar(realizacion: RealizacionResumenResponse): void {
    this.confirmar
      .abrir({
        titulo: `¿Eliminar tu realización de «${realizacion.testNombre}»?`,
        mensaje: 'Se borrará también su corrección. Esta acción no se puede deshacer.',
      })
      .pipe(
        filter(Boolean), // si cancela, aquí se para
        switchMap(() => this.historial.borrar(realizacion.id)), // si confirma, llama a la API
      )
      .subscribe({
        next: () => {
          this.avisos.mostrar('Realización eliminada', 'exito');
          this.recargarTrasBorrar();
        },
        error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
      });
  }

  /**
   * Vuelve a pedir la página en la que estábamos. Si acabamos de borrar el único elemento
   * de una página que no es la primera, esa página ya no existe: retrocedemos una.
   */
  private recargarTrasBorrar(): void {
    const actual = this.pagina();
    const retroceder = actual !== null && actual.content.length === 1 && actual.page > 0;
    this.cargar(retroceder ? actual.page - 1 : (actual?.page ?? 0));
  }
}
```

> **Cosas a fijarte:**
> - La app **no usa zone.js**: por eso el estado es una `signal` (`pagina`) y la plantilla la lee con `pagina()`.
> - El componente se llama `MisRealizaciones`, **sin** sufijo «Component» (convención del proyecto).
> - Tras borrar, `recargarTrasBorrar()` vuelve a la página actual; si borraste el único elemento de una página que no es la primera, retrocede una (si no, te quedarías en una página vacía).
> - Los errores (`403`, `404`…) llegan del back como *Problem Details* y `mensajeDeError(err)` saca el texto.

#### 2b · `mis-realizaciones.html`

```html
<section class="historial">
  <header class="historial__cabecera">
    <h1>Mis realizaciones</h1>
  </header>

  @if (pagina(); as p) {
    @if (p.totalElements === 0) {
      <div class="historial__vacio">
        <p class="texto-secundario">Todavía no has hecho ningún test.</p>
        <a class="btn btn--primario" routerLink="/app/tests">Ir al catálogo</a>
      </div>
    } @else {
      <table class="historial__tabla">
        <thead>
          <tr>
            <th>Test</th>
            <th>Fecha</th>
            <th>Estado</th>
            <th>Nota</th>
            <th>Aciertos</th>
            <th>Fallos</th>
            <th>En blanco</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          @for (r of p.content; track r.id) {
            <tr>
              <td>{{ r.testNombre }}</td>
              <td>{{ r.fechaInicio | date: 'dd/MM/yyyy HH:mm' }}</td>
              <td>
                <span
                  class="badge"
                  [class.badge--verde]="r.estado === 'FINALIZADA'"
                  [class.badge--naranja]="r.estado === 'EN_CURSO'"
                >
                  {{ r.estado === 'FINALIZADA' ? 'Finalizada' : 'En curso' }}
                </span>
              </td>
              <!-- Una realización en curso aún no tiene nota -->
              <td>{{ r.estado === 'FINALIZADA' ? (r.nota | number: '1.1-1') : '—' }}</td>
              <td>{{ r.aciertos }}</td>
              <td>{{ r.fallos }}</td>
              <td>{{ r.enBlanco }}</td>
              <td class="historial__acciones">
                @if (r.estado === 'FINALIZADA') {
                  <a class="btn btn--fantasma" [routerLink]="['/app/realizaciones', r.id]">
                    Ver resultado
                  </a>
                }
                <button type="button" class="btn btn--peligro" (click)="borrar(r)">Eliminar</button>
              </td>
            </tr>
          }
        </tbody>
      </table>
    }

    <app-paginador [pagina]="p" etiqueta="realizaciones" (cambioPagina)="cargar($event)" />
  }
</section>
```

> **Cosas a fijarte:**
> - Una realización `EN_CURSO` no tiene nota: muestra `—` y **no** ofrece «Ver resultado».
> - El enlace es **absoluto** (`['/app/realizaciones', r.id]`) porque esta pantalla ya está en `/app/realizaciones` y uno relativo se confundiría.
> - Con 0 resultados se ve un mensaje y el botón «Ir al catálogo» (`/app/tests`).

#### 2c · `mis-realizaciones.scss`

```scss
.historial {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);

  &__cabecera {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-4);
  }

  &__vacio {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-3);
    padding: var(--space-5);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
  }

  &__tabla {
    width: 100%;
    border-collapse: collapse;
    background: var(--color-surface);
    border: 1px solid var(--color-border);

    th,
    td {
      padding: var(--space-3) var(--space-4);
      text-align: left;
      border-bottom: 1px solid var(--color-border);
    }

    th {
      font: var(--font-label);
      color: var(--color-text-muted);
    }
  }

  &__acciones {
    display: flex;
    gap: var(--space-2);
  }
}
```

#### 2d · Enganchar la ruta

**Fichero:** `src/app/app.routes.ts`. Dentro del bloque `path: 'app'`, busca la ruta de U6:

```ts
      {
        path: 'realizaciones',
        loadComponent: pendiente,
        data: { pantalla: 'U6 · Mis realizaciones' },
      },
```

y **cambia solo la línea del `loadComponent`**:

```ts
      {
        path: 'realizaciones',
        loadComponent: () =>
          import('./pages/user/mis-realizaciones/mis-realizaciones').then(
            (m) => m.MisRealizaciones,
          ),
        data: { pantalla: 'U6 · Mis realizaciones' },
      },
```

> ¡Ojo! Hay **dos** rutas `realizaciones` en el fichero (la de `app` y la de `admin`). Esta es la de `app`. La de `admin` es el Paso 3. Y deja intacta la de `realizaciones/:id` (U5, es de HU-06).

**Probar** en <http://localhost:4200/app/realizaciones> (con el back de tu rama arrancado):

| Qué compruebas | Debe verse |
|---|---|
| Tabla | **3 filas** (las de `user`): la «En curso» (hace 10 min) primero, luego la de ayer, luego la de hace 3 días |
| Estado | Insignia **verde «Finalizada»** y **naranja «En curso»** |
| Nota | Las finalizadas con un decimal (p. ej. `7.5`); la en curso con `—` |
| Acciones | «Ver resultado» solo en las finalizadas; «Eliminar» en todas |
| Pie | `Mostrando 1–3 de 3 realizaciones` |
| «Ver resultado» | Lleva a `/app/realizaciones/<id>` (hoy muestra *Pendiente*: es normal hasta HU-06) |
| «Eliminar» → *Cancelar* | Cierra el diálogo y **no** borra |
| «Eliminar» → *Sí, eliminar* | Aviso verde «Realización eliminada» y la tabla pasa a 2 filas |
| Borrar las 3 | Aparece «Todavía no has hecho ningún test.» y el botón «Ir al catálogo» |
| Back caído (párala) y recarga | Aviso rojo con el error, sin romper la pantalla |

Para ver la paginación sin tener 11 realizaciones, **prueba temporal** en el servicio: cambia `new HttpParams().set('page', page)` de `listarMias` por `new HttpParams().set('page', page).set('size', 2)`; verás 2 páginas. **Devuélvelo a como estaba antes del commit.**

> Reiniciar el back restaura los datos del seed (H2 en memoria).

**Commit:**

```bash
git add src/app/pages/user src/app/app.routes.ts
git commit -m "HU-07 front: pantalla U6 Mis realizaciones con borrado"
```

---

### Paso 3 · Pantalla A12 «Realizaciones» del admin (y A13)

**Para qué:** el ADMIN ve las realizaciones de todos, filtra y borra. Es casi igual que U6, más una fila de filtros y la columna *Usuario*.

Crea la carpeta `src/app/pages/admin/realizaciones-admin/` con **tres ficheros**.

#### 3a · `realizaciones-admin.ts`

```ts
import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { filter, switchMap } from 'rxjs';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { PageResponse, RealizacionResumenResponse } from '../../../core/models';
import {
  FiltrosRealizaciones,
  HistorialRealizaciones,
} from '../../../core/services/historial-realizaciones';
import { ConfirmarBorrado } from '../../../shared/confirmar-borrado/confirmar-borrado';
import { Paginador } from '../../../shared/paginador/paginador';

/** Convierte lo escrito en un filtro en número; vacío o no numérico = sin filtrar (null). */
function aFiltro(texto: string): number | null {
  const limpio = texto.trim();
  if (limpio === '') {
    return null;
  }
  const numero = Number(limpio);
  return Number.isInteger(numero) && numero > 0 ? numero : null;
}

/** A12: realizaciones de todos los usuarios (y A13, el diálogo de borrado). */
@Component({
  selector: 'app-realizaciones-admin',
  imports: [DatePipe, DecimalPipe, Paginador],
  templateUrl: './realizaciones-admin.html',
  styleUrl: './realizaciones-admin.scss',
})
export class RealizacionesAdmin implements OnInit {
  private readonly historial = inject(HistorialRealizaciones);
  private readonly avisos = inject(Avisos);
  private readonly confirmar = inject(ConfirmarBorrado);

  /** Lo que devuelve el back. null hasta que llega la primera respuesta. */
  readonly pagina = signal<PageResponse<RealizacionResumenResponse> | null>(null);

  /** Los filtros que están aplicados ahora mismo. */
  private filtros: FiltrosRealizaciones = { usuarioId: null, testId: null };

  ngOnInit(): void {
    this.cargar(0);
  }

  cargar(numeroPagina: number): void {
    this.historial.listarTodas(numeroPagina, this.filtros).subscribe({
      next: (respuesta) => this.pagina.set(respuesta),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  /** Al cambiar un filtro se vuelve siempre a la primera página. */
  filtrar(usuario: string, test: string): void {
    this.filtros = { usuarioId: aFiltro(usuario), testId: aFiltro(test) };
    this.cargar(0);
  }

  borrar(realizacion: RealizacionResumenResponse): void {
    this.confirmar
      .abrir({
        titulo: `¿Eliminar la realización de ${realizacion.username}?`,
        mensaje: `Test «${realizacion.testNombre}». Se borrará también su corrección. Esta acción no se puede deshacer.`,
      })
      .pipe(
        filter(Boolean),
        switchMap(() => this.historial.borrar(realizacion.id)),
      )
      .subscribe({
        next: () => {
          this.avisos.mostrar('Realización eliminada', 'exito');
          this.recargarTrasBorrar();
        },
        error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
      });
  }

  /** Igual que en U6: si se borra el único elemento de una página que no es la primera, retrocede. */
  private recargarTrasBorrar(): void {
    const actual = this.pagina();
    const retroceder = actual !== null && actual.content.length === 1 && actual.page > 0;
    this.cargar(retroceder ? actual.page - 1 : (actual?.page ?? 0));
  }
}
```

> **Cosas a fijarte:**
> - `aFiltro()` convierte el texto de un campo en número: vacío, no numérico o `≤ 0` → `null` (sin filtrar).
> - Al filtrar siempre vuelves a la **página 0**; al paginar se conservan los filtros (están guardados en `this.filtros`).
> - **Filtros por id:** el back filtra por `usuarioId` y `testId`. Sin ver el Figma no sé si A12 tiene desplegables o buscador; si lo tiene, se cambia aquí sin tocar el back (cuando estén mergeados los servicios de usuarios y tests).

#### 3b · `realizaciones-admin.html`

```html
<section class="realizaciones">
  <header class="realizaciones__cabecera">
    <h1>Realizaciones</h1>
  </header>

  <!-- Filtros opcionales: se aplican con Enter o con el botón. Vacío = sin filtrar. -->
  <div class="realizaciones__filtros">
    <div class="campo">
      <label for="filtro-usuario">Id de usuario</label>
      <input
        #usuario
        id="filtro-usuario"
        type="number"
        min="1"
        placeholder="Todos"
        (keyup.enter)="filtrar(usuario.value, test.value)"
      />
    </div>
    <div class="campo">
      <label for="filtro-test">Id de test</label>
      <input
        #test
        id="filtro-test"
        type="number"
        min="1"
        placeholder="Todos"
        (keyup.enter)="filtrar(usuario.value, test.value)"
      />
    </div>
    <button type="button" class="btn btn--secundario" (click)="filtrar(usuario.value, test.value)">
      Filtrar
    </button>
  </div>

  @if (pagina(); as p) {
    @if (p.totalElements > 0) {
      <table class="realizaciones__tabla">
        <thead>
          <tr>
            <th>Usuario</th>
            <th>Test</th>
            <th>Fecha</th>
            <th>Estado</th>
            <th>Nota</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          @for (r of p.content; track r.id) {
            <tr>
              <td>{{ r.username }}</td>
              <td>{{ r.testNombre }}</td>
              <td>{{ r.fechaInicio | date: 'dd/MM/yyyy HH:mm' }}</td>
              <td>
                <span
                  class="badge"
                  [class.badge--verde]="r.estado === 'FINALIZADA'"
                  [class.badge--naranja]="r.estado === 'EN_CURSO'"
                >
                  {{ r.estado === 'FINALIZADA' ? 'Finalizada' : 'En curso' }}
                </span>
              </td>
              <td>{{ r.estado === 'FINALIZADA' ? (r.nota | number: '1.1-1') : '—' }}</td>
              <td class="realizaciones__acciones">
                <button type="button" class="btn btn--peligro" (click)="borrar(r)">Eliminar</button>
              </td>
            </tr>
          }
        </tbody>
      </table>
    }

    <app-paginador [pagina]="p" etiqueta="realizaciones" (cambioPagina)="cargar($event)" />
  }
</section>
```

#### 3c · `realizaciones-admin.scss`

```scss
.realizaciones {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);

  &__cabecera {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-4);
  }

  // Reutiliza los estilos globales de .campo; aquí solo los ponemos en fila con el botón
  &__filtros {
    display: flex;
    align-items: flex-end;
    gap: var(--space-3);
    max-width: 520px;
  }

  &__tabla {
    width: 100%;
    border-collapse: collapse;
    background: var(--color-surface);
    border: 1px solid var(--color-border);

    th,
    td {
      padding: var(--space-3) var(--space-4);
      text-align: left;
      border-bottom: 1px solid var(--color-border);
    }

    th {
      font: var(--font-label);
      color: var(--color-text-muted);
    }
  }

  &__acciones {
    display: flex;
    gap: var(--space-2);
  }
}
```

#### 3d · Enganchar la ruta

**Fichero:** `src/app/app.routes.ts`. Ahora dentro del bloque `path: 'admin'`, busca:

```ts
      {
        path: 'realizaciones',
        loadComponent: pendiente,
        data: { pantalla: 'A12 · Realizaciones' },
      },
```

y **cambia solo el `loadComponent`**:

```ts
      {
        path: 'realizaciones',
        loadComponent: () =>
          import('./pages/admin/realizaciones-admin/realizaciones-admin').then(
            (m) => m.RealizacionesAdmin,
          ),
        data: { pantalla: 'A12 · Realizaciones' },
      },
```

**Probar** en <http://localhost:4200/admin/realizaciones> (reinicia el back antes para recuperar los 5 datos). Los ids de usuarios y tests se ven en la consola H2 (`/h2-console`): `SELECT id, username FROM usuario;` y `SELECT id, nombre FROM test;` (normalmente `admin=1`, `user=2`, `lucia=3`).

| Qué compruebas | Debe verse |
|---|---|
| Sin filtros | **5 filas**, con la columna *Usuario* (`user` ×3 y `lucia` ×2) |
| Id de usuario = id de lucia → *Filtrar* (o `Enter`) | **2 filas** |
| Solo id de test del primer test | **3 filas** |
| Usuario lucia + ese test | **1 fila** |
| Un id que no existe (p. ej. `999`) | `No hay realizaciones` y sin tabla |
| Vaciar los dos campos → *Filtrar* | Vuelven las 5 |
| «Eliminar» → confirmar | Aviso verde, la fila desaparece y los filtros **se mantienen** |

> Mientras no esté HU-02, el back deja a cualquiera entrar en `/admin/realizaciones` y la API responde igual: es lo esperado.
> El caso «ADMIN borra la realización de otro» funcionará de verdad con el token de `admin` cuando se mergee HU-02: ahora el back cree que eres siempre `user`, así que borrar una de `lucia` desde aquí devolverá **403** y verás el aviso rojo (eso también es una prueba válida de que el error se muestra bien).

**Commit:**

```bash
git add src/app/pages/admin/realizaciones-admin src/app/app.routes.ts
git commit -m "HU-07 front: pantalla A12 Realizaciones del admin con filtros y borrado"
```

---

### Paso 4 · Comprobaciones finales

```bash
npm test -- --watch=false            # todo en verde
npm run build                        # igual que el CI
npx prettier --check src/app/core/services/historial-realizaciones*.ts src/app/pages/user src/app/pages/admin/realizaciones-admin
```

- Si `npm run build` falla con `Inlining of fonts failed ... fonts.googleapis.com`, es solo falta de internet en tu máquina: es la descarga de la fuente. En el CI sí hay red. Para comprobar solo el código: `npx ng build --configuration development`.
- Si Prettier se queja de tus ficheros: `npx prettier --write <fichero>` y vuelve a hacer commit. **No** lo ejecutes sobre `app.routes.ts` entero: en `develop` ya hay líneas de otras HU sin formatear y generarías cambios que no son tuyos.

Revisa que solo has tocado lo tuyo:

```bash
git status                       # working tree clean
git diff origin/develop --stat   # debe listar solo: app.routes.ts + los 2 ficheros del servicio + las 2 carpetas de pages
```

---

## Parte 3 · Subir la rama y abrir la Pull Request

```bash
git push -u origin feature/HU-07-historial-realizaciones
```

En GitHub (repo `opify-frontend`): **Base `develop`** · Compare `feature/HU-07-historial-realizaciones`. La plantilla de PR sale sola. Rellénala así:

- **HU y qué hace:** «HU-07 · Historial de realizaciones (front)». Añade las pantallas U6 (+U7) y A12 (+A13): listado paginado, borrado con confirmación y, en el admin, filtro por id de usuario y de test. Usa el paginador, el diálogo de borrado y los avisos de HU-01.
- **Cómo probarlo:** arrancar el back desde `feature/HU-07-historial-realizaciones` (perfil dev) y el front con `npm start`; entrar en `/app/realizaciones` y `/admin/realizaciones` y seguir las tablas de los pasos 2 y 3.
- **Qué mirar con más atención:** `recargarTrasBorrar()` (retrocede de página si se vacía la última); `aFiltro()`; que no se mandan filtros vacíos a la API.
- **Decisiones y pendientes:**
  - El filtro de A12 es por **id** (lo que ofrece el back); si el Figma pide desplegables se cambia cuando estén los servicios de usuarios (HU-09) y tests (HU-04).
  - «Ver resultado» enlaza a U5, que carga *Pendiente* hasta que se mergee HU-06.
  - Depende de la PR del back de HU-07 (`GET /realizaciones/mias`, `DELETE /realizaciones/{id}`, `GET /admin/realizaciones`): **mergear primero la del back**.
- **Capturas:** U6 con datos, U6 vacía, el diálogo de borrado, A12 con filtros (usa el modo claro del navegador y recorta el menú lateral si hace falta).
- **Checklist:** CI en verde · PR a `develop` · no cambia DTOs ni `core/models` · rutas solo con los 2 `loadComponent` · sin `console.log` · log de IA subido (`ia/molinahejav26-ops/HU-07_front_2026-12-16.md`).
- **Closes #<n>** con el número de la issue de HU-07 **de este repo**.

El compañero revisa y mergea con *squash*. **Tú no mergeas.** Orden recomendado: primero la PR del back, después la del front.

Si `develop` avanza y GitHub avisa de conflictos en `app.routes.ts` (muy probable: HU-02, HU-04 y HU-10 también lo tocan):

```bash
git fetch origin
git merge origin/develop
# En app.routes.ts: quédate con LOS DOS lados (lo suyo y tus 2 loadComponent), borra las marcas <<<<<<< ======= >>>>>>>
git add src/app/app.routes.ts
git commit
git push
```

---

## Parte 4 · Problemas frecuentes

| Síntoma | Causa probable y solución |
|---|---|
| La ruta sigue mostrando «Pendiente» | No cambiaste el `loadComponent` de **esa** ruta (hay dos `realizaciones`: `app` y `admin`), o `ng serve` no recargó: párala y `npm start` |
| Aviso rojo «Ha ocurrido un error inesperado» al entrar | El back no está arrancado, o no es tu rama (no existe `/realizaciones/mias`). Mira la terminal del back |
| Error `CORS` en la consola del navegador | El front debe correr en `http://localhost:4200` (el back lo permite). Si usas otro puerto, vuelve a `npm start` |
| La tabla sale vacía | El back arrancó sin seed (perfil distinto de `dev`) o ya borraste todo: reinicia el back |
| `Could not resolve ...` / error de import al compilar | Ruta mal escrita en `app.routes.ts` o nombre de carpeta distinto. Comprueba `./pages/user/mis-realizaciones/mis-realizaciones` y `./pages/admin/realizaciones-admin/realizaciones-admin` |
| `Can't bind to 'pagina' since it isn't a known property of 'app-paginador'` | Falta `Paginador` en el `imports` del componente |
| `No pipe found with name 'date'` / `'number'` | Faltan `DatePipe` o `DecimalPipe` en el `imports` del componente |
| El enlace «Ver resultado» lleva a otra pantalla | Es un enlace relativo: debe ser `['/app/realizaciones', r.id]` (con `/app` al principio) |
| `npm ci` falla o faltan `@angular/cdk`/`@lucide/angular` | Estás en una rama anterior a HU-01: `git pull origin develop` y repite `npm ci` |
| Borras una ajena y sale un aviso rojo | Es lo esperado hoy: el usuario actual es `user` (403 del back) |

---

## Parte 5 · Qué falta cuando se mergee HU-02 (JWT)

- Hará falta **iniciar sesión**: entra como `user` (para U6) y como `admin` (para A12). Las credenciales del seed están en el README del back.
- Repite las pruebas: con `admin` borra la realización de `lucia` (debe dar **204**) y con `user` intenta entrar en `/admin/realizaciones` (te debe sacar el `roleGuard`).
- Si el interceptor JWT ya añade el token, **no tienes que cambiar nada** en tus servicios: usan `HttpClient`.
