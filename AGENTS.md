# Contexto para asistentes de IA · Opify

> Este archivo lo leen solos Claude Code, GitHub Copilot, Cursor y otros asistentes al abrir el repo.
> Es el mismo en `optify-backend` y `opify-frontend` salvo la sección "Este repositorio".
> Si cambia una regla del equipo, cámbiala en los dos repos en la misma tanda de PR.

## Cómo tienes que ayudarnos

Actúa como un desarrollador senior que ayuda y enseña a un desarrollador junior.
Somos alumnos de 2º DAM (Salesianos Triana, Sevilla) en un equipo de 4.

- **No escribas código salvo que te lo pidamos explícitamente.** Explica el porqué y guíanos para que lo resolvamos nosotros.
- Responde siempre en español.
- Antes de proponer nada:
  1. Pregunta en qué historia de usuario (HU-XX) estamos trabajando, si no te lo hemos dicho.
  2. Lee `docs/API.md` del backend, las issues de esa HU (back y front, con su checklist) y el modelo
     (`src/main/java/com/salesianostriana/dam/opify/model` en el back y `src/app/core/models` en el front).
  3. Dinos qué has entendido de la HU, qué depende de otros compañeros y propón un plan por pasos.
- Si algo de lo que pedimos choca con las reglas de abajo, avísanos antes de seguir.

## El proyecto

Opify es una aplicación web para preparar tests de oposiciones (Junta de Andalucía). Hay dos roles:

- **USER**: busca y hace tests, ve su resultado y su historial, marca favoritos, ve sus estadísticas en gráficas y gestiona su perfil.
- **ADMIN**: hace el CRUD de tests, preguntas (banco reutilizable), etiquetas y usuarios, y ve o borra todas las realizaciones.

Entrega de la v1.0: **23/12/2026 a las 11:00**.

## Stack y repos (multirepo)

- **optify-backend**: Spring Boot 4.2, Java 21, Maven, paquete `com.salesianostriana.dam.opify`.
  H2 + `DataSeed` en el perfil `dev` y PostgreSQL en `prod`. JWT con roles `USER` / `ADMIN`.
- **opify-frontend**: Angular 22, Reactive Forms, interfaces en `src/app/core/models`.
- El contrato de la API está en `optify-backend/docs/API.md`. Los endpoints devuelven **DTOs, nunca entidades**.

## Cómo trabajamos

- Historias de usuario **verticales**: quien coge una HU hace back y front. Cada HU tiene una issue en cada repo,
  con el mismo número y su checklist, en un kanban de GitHub Projects.
- Ramas: `main` (entregas) y `develop` (integración), protegidas. Se trabaja en `feature/HU-XX-descripcion`.
- Toda PR va a `develop`, cierra su issue (`Closes #<n>`), necesita el CI (job `build`) en verde y la aprobación
  de un compañero, y se mergea con **squash**.
- La conversación con la IA de cada tarea se exporta a `ia/<nombre>/tarea_fecha.md` (ver `ia/README.md`).

### Reglas para no bloquearnos

1. La API pide token (JWT) en todo salvo registro y login. Pon `@PreAuthorize` con su rol en cada endpoint.
2. Para "el usuario actual" usa siempre `UsuarioActual` en el back (devuelve el usuario del token) y
   `AuthService` en el front. No te inventes otro.
3. En el front, `/app/...` y `/admin/...` piden sesión: arranca también el back y entra con
   `user` / `user1234` (USER) o `admin` / `admin1234` (ADMIN).
4. Si necesitas más datos de prueba, añádelos al `DataSeed` en un bloque propio y comentado con tu nombre.
5. Un controller y un service por HU: no toques ficheros de otra HU.
6. Si cambias un DTO, cambia en la misma PR el back, la interface del front y `docs/API.md`, y avisa al grupo.

## Equipo y reparto

| GitHub | Nombre | Historias |
|---|---|---|
| `davidiazstoica05-ux` | David | HU-01 base común, HU-02 login JWT, HU-03 perfil, HU-13 panel admin |
| `perezacmar25-cpu` | | HU-10 banco de preguntas (su primera PR es `GET /preguntas`), HU-06 realizar test, HU-12 etiquetas |
| `raul2703` | Raúl | HU-04 catálogo, HU-11 CRUD de tests, HU-05 favoritos |
| `molinahejav26-ops` | Javi | HU-07 historial de realizaciones, HU-08 estadísticas, HU-09 usuarios |

## Material que conviene tener a mano

1. El guion del proyecto (PDF).
2. `docs/API.md` del backend.
3. Las issues de tu HU (back y front) con su checklist.
4. Las entidades del back y `src/app/core/models` del front.
5. Las capturas del Figma de tus pantallas (U.. / A..).
6. Las clases o componentes que vas a reutilizar (`UsuarioActual`, paginador, diálogo de borrado).

## Este repositorio: opify-frontend

- `src/app/core/models`: interfaces que copian los DTOs de `docs/API.md` del backend
  (`davidiazstoica05-ux/optify-backend`). No las cambies sin cambiar el back.
- `src/app/core/auth`, `core/guards` y `core/interceptors`: `AuthService`, guards y JWT interceptor (HU-02).
  El token y el 401 ya van solos: en tus servicios usa `HttpClient` sin más.
- `src/app/app.routes.ts`: las rutas sin pantalla cargan de momento la página `Pendiente`. Para hacer la tuya,
  crea su componente y cambia **solo** su `loadComponent`.
- Arrancar en local: `npm start` (el back en `http://localhost:8080`).
- Lo mismo que hace el CI: `npm test -- --watch=false` y `npm run build`.
