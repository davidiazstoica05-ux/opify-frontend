# Opify · Web

Cliente web de **Opify** (Angular 22), la aplicación para preparar oposiciones de la Junta de Andalucía haciendo tests.
Proyecto interdisciplinar de 2º DAM (Salesianos Triana). La API está en
[`opify-backend`](https://github.com/davidiazstoica05-ux/opify-backend): sin ella no se puede ni iniciar sesión.

- **USER**: busca y hace tests, ve su resultado y su historial, marca favoritos, ve sus estadísticas y gestiona su perfil.
- **ADMIN**: CRUD de tests, preguntas (banco reutilizable), etiquetas y usuarios, y ve o borra todas las realizaciones.

## Stack

- Angular 22 (componentes standalone, Reactive Forms, router con lazy loading) · Angular CDK
- Gráficas con Chart.js (`ng2-charts`) · iconos con Lucide
- Tests unitarios con Vitest
- En producción, nginx sirve la web y reenvía `/api` a la API

## Dos entornos: ¿cuál uso?

**Si solo quieres probar la app, usa Producción con Docker**: se arranca desde el repo del back y levanta la BD, la
API y esta web con un solo comando.

| | **Desarrollo** | **Producción** |
|---|---|---|
| Para qué | Programar y depurar | Probar o enseñar la app completa como se entrega |
| Cómo se arranca | `npm start` aquí + `./mvnw spring-boot:run` en el back | `docker compose up --build` **en `opify-backend`** |
| Necesitas | Node 22+ y JDK 21 | Docker Desktop |
| Fichero de entorno | `src/environments/environment.development.ts` | `src/environments/environment.ts` |
| URL de la API | `http://localhost:8080` (el back directamente) | `/api` (relativa: nginx la reenvía al back) |
| Dónde se abre | `http://localhost:4200` | `http://localhost` (o el `FRONT_PORT` del `.env`) |
| Usuarios | `admin` / `admin1234`, `user` / `user1234`, `lucia` / `lucia1234` | `admin` con tu `ADMIN_PASSWORD` del `.env` (y `user` / `lucia` si activas la demo) |
| Datos | H2 en memoria: se reinician en cada arranque del back | PostgreSQL: se conservan |

Angular elige el fichero de entorno solo: `ng serve` usa el de desarrollo y `ng build` (lo que hace Docker) el de
producción (ver `fileReplacements` en `angular.json`). En el código, usad siempre `environment.apiUrl`, nunca la
URL escrita a mano.

---

## Entorno de desarrollo

### Requisitos

- **Node 22 o superior** (con npm).
- La API arrancada en el puerto 8080: clona `opify-backend` y ejecuta `./mvnw spring-boot:run`
  (`mvnw.cmd spring-boot:run` en Windows). Necesita JDK 21. Los detalles, en su README.

### Arrancar

```bash
npm install        # solo la primera vez o si cambia package.json
npm start          # = ng serve  →  http://localhost:4200
```

Entra con uno de los usuarios de prueba del back (perfil `dev`):

| Usuario | Contraseña | Rol | Entra en |
|---|---|---|---|
| `user` | `user1234` | USER | `/app/inicio` |
| `lucia` | `lucia1234` | USER | `/app/inicio` |
| `admin` | `admin1234` | ADMIN | `/admin/panel` |

Si el login falla con un error de conexión, es que la API no está arrancada en `http://localhost:8080`.

### Comandos

| Comando | Qué hace |
|---|---|
| `npm start` | Servidor de desarrollo con recarga en caliente (`environment.development.ts`) |
| `npm test -- --watch=false` | Tests unitarios una vez (Vitest). Es lo que hace el CI |
| `npm test` | Tests en modo *watch*: se repiten al guardar |
| `npm run build` | Build de producción en `dist/opify-frontend/browser` (`environment.ts`) |

El CI (GitHub Actions, job `build`) ejecuta `npm ci`, los tests y el build en cada PR a `develop` o `main`.

---

## Entorno de producción (Docker)

Esta web no se arranca sola en producción: la levanta el `docker-compose.yml` del back junto con PostgreSQL y la API.

1. Clona los dos repos **uno al lado del otro**, con estos nombres de carpeta:

   ```bash
   git clone https://github.com/davidiazstoica05-ux/opify-backend.git
   git clone https://github.com/davidiazstoica05-ux/opify-frontend.git
   ```

2. En `opify-backend`, copia `.env.example` como `.env` y rellena las contraseñas y el `JWT_SECRET`. Si quieres ver
   la app con contenido, pon `CARGA_DEMO=true`.
3. Con Docker Desktop abierto, desde `opify-backend`: `docker compose up --build`.
4. Abre `http://localhost` y entra con `admin` y tu `ADMIN_PASSWORD`.

Todas las variables, cómo parar o borrar los datos y los problemas típicos están en el
[README del back](https://github.com/davidiazstoica05-ux/opify-backend#entorno-de-producci%C3%B3n-docker--postgresql).

### Qué hace este repo en Docker

- `Dockerfile`: dos etapas. Node 22 hace `npm ci` y `npm run build`, y una imagen de nginx sin root sirve los
  ficheros generados (escucha en el 8080 del contenedor y Compose lo publica en el `FRONT_PORT`).
- `nginx.conf`:
  - `/api/...` se reenvía al back quitando el prefijo (`/api/tests` → `http://back:8080/tests`). Como el navegador
    solo habla con un origen, no hace falta CORS.
  - Cualquier otra ruta (`/app/tests`, `/admin/panel`...) devuelve `index.html` y decide el router de Angular.
    Así puedes recargar la página o abrir un enlace directo sin que salga un 404.

---

## Estructura

```
src/app
├── core/
│   ├── models/        Interfaces de la API (espejo de los DTOs de docs/API.md del back)
│   ├── services/      Un servicio por recurso de la API (tests, preguntas, realizaciones...)
│   ├── auth/          AuthService: login, registro, logout y usuario conectado
│   ├── guards/        authGuard, roleGuard e invitadoGuard
│   ├── interceptors/  jwtInterceptor (añade el token y cierra sesión con un 401)
│   └── errores/       Traducción de los errores de la API (Problem Details) a mensajes
├── layout/            Marco de login/registro y menú lateral de USER y ADMIN
├── shared/            Paginador, diálogo de borrado, botón de favorito, avisos y errores de campo
├── pages/
│   ├── login/ · registro/ · mi-perfil/
│   ├── user/          Inicio, catálogo, detalle, realizar test, resultado, realizaciones, estadísticas, favoritos
│   └── admin/         Panel, tests, preguntas, etiquetas, realizaciones y usuarios
├── app.routes.ts      Rutas por rol, sacadas del Figma (U1–U11, A1–A17)
└── app.config.ts      HttpClient + interceptor + router con input binding
src/environments       environment.development.ts (ng serve) y environment.ts (ng build)
```

### Rutas principales

| Zona | Rutas | Quién entra |
|---|---|---|
| Acceso | `/login`, `/registro` | Sin sesión (`invitadoGuard`) |
| Usuario | `/app/inicio`, `/app/tests`, `/app/realizaciones`, `/app/estadisticas`, `/app/favoritos`, `/app/perfil` | USER (`authGuard` + `roleGuard`) |
| Administración | `/admin/panel`, `/admin/tests`, `/admin/preguntas`, `/admin/etiquetas`, `/admin/realizaciones`, `/admin/usuarios`, `/admin/perfil` | ADMIN |

## Contrato con la API

Las interfaces de `core/models` copian los DTOs descritos en
[`docs/API.md`](https://github.com/davidiazstoica05-ux/opify-backend/blob/develop/docs/API.md) del back.
Si un DTO cambia en el back, se cambia aquí en la misma tarea.

## Flujo de trabajo

1. Cada funcionalidad es una **issue** (una por historia de usuario, con el mismo número en back y front).
2. Rama desde `develop`: `feature/HU-XX-descripcion`.
3. Pull request a `develop` con `Closes #<n>`, CI (`build`) en verde y **2 aprobaciones** de compañeros. Merge con squash.
4. Para entregar: PR de `develop` a `main` y tag de la versión (`v1.0`).

La carpeta [`ia/`](ia/) guarda las exportaciones de las conversaciones con IA de cada miembro.
