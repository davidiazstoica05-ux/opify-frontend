Closes #<!-- número de la issue de HU-07 en opify-frontend -->

## HU y qué hace

**HU-07 · Consultar y borrar el historial de realizaciones (front)**

Añade las dos pantallas del historial: el USER ve sus realizaciones y puede borrarlas (U6 y el diálogo U7), y el ADMIN ve las de todos con filtro por usuario y por test y también puede borrarlas (A12 y el diálogo A13). Reutiliza el paginador, el diálogo de borrado y los avisos de la base común (HU-01), así que no añade ningún componente genérico nuevo. Esta PR es solo el **front**: los endpoints están en la PR del repo `opify-backend` (**hay que mergear primero esa**).

| Pieza | Dónde | Cómo se usa |
|---|---|---|
| Servicio | `core/services/historial-realizaciones.ts` | `listarMias(page)`, `listarTodas(page, filtros)` y `borrar(id)`. Separado del servicio de "realizar test" (HU-06) para no pisarnos |
| U6 Mis realizaciones (+ U7) | `pages/user/mis-realizaciones/` | Tabla paginada con estado, nota y aciertos/fallos/en blanco. «Ver resultado» (solo finalizadas) y «Eliminar» con confirmación |
| A12 Realizaciones (+ A13) | `pages/admin/realizaciones-admin/` | Tabla paginada con columna Usuario, filtros por id de usuario y de test, y «Eliminar» con confirmación |
| Rutas | `app.routes.ts` | Solo se cambian los dos `loadComponent` de `app/realizaciones` y `admin/realizaciones` |
| Tests | `historial-realizaciones.spec.ts` | 3 tests del servicio: URL y parámetros de cada llamada |

## Cómo probarlo

1. Back desde la rama `feature/HU-07-historial-realizaciones` (perfil dev, con los datos de prueba): `./mvnw spring-boot:run`. Front: `npm ci` y `npm start`.
2. Entra en `http://localhost:4200/app/realizaciones`:
   - Deben salir **3 filas** de `user`: primero la «En curso» (nota `—` y sin «Ver resultado»), luego las finalizadas.
   - «Eliminar» → *Cancelar* no borra. *Sí, eliminar* muestra el aviso verde «Realización eliminada» y la tabla pasa a 2 filas.
   - Al borrar todas aparece «Todavía no has hecho ningún test.» con el botón «Ir al catálogo».
3. Entra en `http://localhost:4200/admin/realizaciones`:
   - Sin filtros salen **5 filas** (3 de `user` y 2 de `lucia`).
   - Con el id de `lucia` salen 2; con el id de un test salen las de ese test; con los dos, solo las que cumplen ambos. Vaciar los campos y pulsar «Filtrar» (o `Enter`) devuelve las 5.
   - Borrar una realización de `lucia` desde aquí da un **aviso rojo (403)**: es lo esperado hasta HU-02, porque el back cree que el usuario actual es siempre `user`.
4. `npm test -- --watch=false` (todo en verde) y `npm run build`.

> Los ids de usuarios y tests se ven en la consola H2 del back (`/h2-console`): `SELECT id, username FROM usuario;` y `SELECT id, nombre FROM test;`.

## Qué mirar con más atención

- `recargarTrasBorrar()` (en los dos componentes): tras borrar vuelve a pedir la página actual; si se borró el único elemento de una página que no es la primera, retrocede una para no quedarse en una página vacía.
- `aFiltro()` en `realizaciones-admin.ts` y `listarTodas()` en el servicio: un filtro vacío o no numérico no se manda a la API (si no, la URL llevaría `?usuarioId=null` y el back respondería 400).
- La app no usa zone.js: el estado de las dos pantallas es una `signal` y la plantilla la lee con `pagina()`.

## Decisiones y cosas pendientes

- **Filtros de A12 por id** (lo que ofrece el back). Si el Figma pide desplegables, se cambia aquí cuando estén mergeados los servicios de usuarios (HU-09) y de tests (HU-04), sin tocar el back.
- **«Ver resultado»** enlaza a `/app/realizaciones/:id` (U5), que carga *Pendiente* hasta que se mergee HU-06.
- **Sin HU-02 no hay roles reales:** hoy cualquiera entra en `/admin/...` y el back cree que el usuario es `user`. Cuando se mergee, repetir las pruebas con `user` (U6) y con `admin` (A12 y borrar la realización de otro, que debe dar 204).
- `app.routes.ts` también lo tocan HU-02, HU-04 y HU-10: si hay conflicto de merge, se conservan los dos lados.

## Capturas

<!-- U6 con datos, U6 vacía, el diálogo de borrado y A12 con filtros. Si es posible, al lado de la pantalla del Figma (U6, U7, A12, A13). -->

## Checklist

- [ ] El CI (job `build`) está en verde.
- [x] La PR va a `develop` y solo toca ficheros de mi HU (el servicio, dos carpetas de `pages` y dos líneas de `app.routes.ts`).
- [x] No cambia ningún DTO ni las interfaces de `core/models`.
- [x] Pantallas nuevas con su ruta en `app.routes.ts` (los dos `loadComponent`).
- [x] Sin `console.log`, código comentado ni ficheros de mi máquina (`.vscode/`, `.env`, `analytics` en `angular.json`).
- [ ] He subido el log de la IA a `ia/molinahejav26-ops/HU-07_front_2026-12-16.md`.
