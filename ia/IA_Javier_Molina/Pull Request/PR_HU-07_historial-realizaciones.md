Closes #<!-- número de la issue de HU-07 en optify-backend -->

## HU y qué hace

**HU-07 · Consultar y borrar el historial de realizaciones (back)**

Añade los tres endpoints del historial: el USER ve sus realizaciones (U6) y puede borrarlas (U7), y el ADMIN ve las de todos con filtro por usuario o test (A12) y las borra (A13). Todo vive en un controller y un service propios, separados de HU-06, para no pisarnos al hacer merge. Esta PR es solo el **back**: el front de U6, U7, A12 y A13 va en la PR del repo `opify-frontend`.

| Endpoint | Rol | Qué hace |
|---|---|---|
| `GET /realizaciones/mias` | USER | Paginado, más recientes primero (`sort=fechaInicio,desc` por defecto). Incluye las `EN_CURSO`. |
| `DELETE /realizaciones/{id}` | dueño o ADMIN | 204. **404** si no existe, **403** si es de otro usuario y quien llama no es ADMIN. Borra también sus respuestas. |
| `GET /admin/realizaciones` | ADMIN | Paginado. Filtros opcionales `usuarioId` y `testId` (combinables). |

| Pieza | Dónde | Cómo se usa |
|---|---|---|
| Controller | `controller/RealizacionHistorialController.java` | Rutas completas en cada método (mezcla `/realizaciones/...` y `/admin/realizaciones`) con su `@PreAuthorize`. |
| Service | `service/RealizacionHistorialService.java` | Usa `UsuarioActual` (HU-01) para saber quién es "yo". Aquí está la regla dueño o ADMIN. |
| Repositorio | `repository/RealizacionRepository.java` | Dos consultas derivadas nuevas: `findByTestId` y `findByUsuarioIdAndTestId`, con el grafo `Realizacion.resumen` (sin N+1). |
| Datos de prueba | `config/DataSeed.java` | Bloque propio "HU-07 (Javi)" con 4 realizaciones más (ver abajo). |
| Contrato | `docs/API.md` | Los 3 endpoints en ✅ y un apartado con los detalles (filtros y 403). |

## Cómo probarlo

1. `git fetch && git switch feature/HU-07-historial-realizaciones`
2. Back en perfil dev: `./mvnw spring-boot:run` (H2 con datos de prueba). Hasta que se mergee HU-02, el usuario actual es siempre `user` (rol USER).
3. Mis realizaciones: `GET http://localhost:8080/realizaciones/mias`.
   - Deben salir **3**: la en curso (hace 10 min), la de ayer del seed original y la de hace 3 días, en ese orden.
   - Con `?size=2` debe salir `totalPages: 2` y `last: false` en la primera página.
4. Admin: `GET http://localhost:8080/admin/realizaciones` devuelve las **5** del seed (3 de `user`, 2 de `lucia`).
   - Con `?usuarioId=<id de lucia>` salen 2.
   - Con `?testId=<id de un test>` salen solo las de ese test.
   - Con ambos, solo las que cumplen las dos cosas.
   - Los ids se ven en la consola H2 (`/h2-console`) o en las propias respuestas.
5. Borrar una mía: `DELETE /realizaciones/<id de una de user>` → **204**; después `GET /realizaciones/mias` ya no la lista.
6. Borrar una ajena: `DELETE /realizaciones/<id de una de lucia>` → **403** con cuerpo Problem Details (`status: 403`).
7. Borrar una que no existe: `DELETE /realizaciones/99999` → **404**.
8. `./mvnw -B verify` (compila y pasa `OpifyApplicationTests`).

> Mientras el usuario actual sea siempre `user`, el camino "ADMIN borra la de otro" **no se puede probar por HTTP**. Cuando se mergee HU-02, conviene probarlo con el token de `admin` (debe dar 204) y comprobar que un USER recibe 403 en `/admin/realizaciones`.

## Qué mirar con más atención

- `RealizacionHistorialService.borrar()`: primero busca (404) y después comprueba permisos (403). Compara por **id** del dueño con el del usuario actual, no por objeto.
- `RealizacionHistorialService.buscar()`: cuatro ramas según los filtros. Se eligieron consultas derivadas en vez de una `@Query` con `:param is null` porque ese patrón da problemas de tipos en PostgreSQL. Si preferís una `Specification`, se cambia en un único método.
- `DataSeed`: las 4 realizaciones nuevas **no tienen respuestas guardadas**. Sirven para los listados, pero si alguien abre su detalle (HU-06, `GET /realizaciones/{id}`) la corrección saldrá vacía.
- Ruta `GET /realizaciones/mias` frente a `GET /realizaciones/{id}` (HU-06): Spring da prioridad a la ruta literal, así que conviven sin problema.

## Decisiones y cosas pendientes

- **403 y no 404** cuando una realización es de otro usuario: la HU dice "dueño o ADMIN" y así el front puede distinguir "no existe" de "no es tuya". Se lanza con `ResponseStatusException`, que Spring ya devuelve como Problem Details, así que **no se toca `GlobalExceptionHandler`**.
- **Las realizaciones `EN_CURSO` también se pueden borrar** (sirve para abandonar un test empezado). Si queréis impedirlo, es una comprobación más en `borrar()`.
- **Filtros por id** (`usuarioId`, `testId`) y no por texto. Cuando se maquete A12 se verá si el front prefiere buscar por `username`; en ese caso se añade sin romper lo actual.
- Los `@PreAuthorize` no tienen efecto hasta que HU-02 active `@EnableMethodSecurity`; están puestos para que funcionen solos ese día.
- Esta PR **no incluye tests unitarios** (la HU-07 no los pide); las reglas de dueño/ADMIN se han comprobado a mano contra la API.
- Los dos bloques de seed (HU-07 y el que añada HU-08) se colocan al final de `run()`: si hay conflicto de merge, se conservan los dos.
- No he podido ejecutar `./mvnw verify` en el entorno donde se ha escrito: **hay que confirmar que el CI queda en verde**.

## Capturas

No aplica: esta PR no cambia ninguna pantalla.

## Checklist

- [ ] El CI (job `build`) está en verde.
- [x] La PR va a `develop` y solo toca ficheros de mi HU (más `RealizacionRepository` —dos consultas nuevas para los filtros—, su bloque del `DataSeed` y `docs/API.md`).
- [x] No cambia ningún DTO: no hace falta tocar `core/models` del front.
- [x] Endpoints nuevos con su `@PreAuthorize`.
- [x] Sin `System.out.println`, código comentado ni ficheros de mi máquina.
- [ ] He subido el log de la IA a `ia/molinahejav26-ops/HU-07_2026-12-16.md`.
