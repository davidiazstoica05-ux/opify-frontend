# HU-04 · Catálogo de tests (front) — 16/12/2026

Conversación de trabajo para la parte front de la HU-04: catálogo U2 y detalle U3. Respuestas del asistente resumidas.

---

**Raúl:** El back de la HU-04 ya está, así que pasamos al front. Hay que hacer el service de tests, la pantalla U2 (catálogo con búsqueda, filtro por etiqueta y paginación) y la U3 (el detalle). Igual que en el back: una tarea y un commit cada vez. Usa lo que ya tiene el proyecto (signals, el `Paginador`, los services sin sufijo `Service`). Cuéntame el plan y empieza por el paso 1.

**Asistente:** Plan: service `Tests` en `core/services/tests.ts`, pantalla U2 `catalogo-tests` con búsqueda, filtro por etiqueta y `Paginador`, y U3 `detalle-test`.

**Raúl:** Antes de empezar, dime cómo me muevo al repo de front y qué rama tengo que usar.

**Asistente:** `cd ~/Desktop/OPIFY/opify-frontend` y rama `feature/HU-04-catalogo-tests` desde `develop`.

**Raúl:** Commit hecho. Sigue con la U2 y la U3; para los filtros usa Reactive Forms y que las rutas carguen en lazy.

**Asistente:** U2 con signals y Reactive Forms, rutas lazy con `loadComponent`. U3 recibe el `id` por `withComponentInputBinding`.

**Raúl:** Hecho. Revisa que no se haya perdido ningún archivo por el camino y que compile y pasen los tests.

**Asistente:** Tras un `rebase --abort` se había perdido `tests.ts` (añadido sin commit); lo recupera en un commit aparte. Compila con `ng build` y pasan los tests.
