# Opify · Web

Cliente web de **Opify** (Angular 22) para preparar oposiciones de la Junta de Andalucía haciendo tests.
Proyecto interdisciplinar de 2º DAM (Salesianos Triana). La API está en el repo `optify-backend`.

## Arrancar en local

Requisitos: Node 22 o superior.

```bash
npm install
npm start          # = ng serve  ->  http://localhost:4200
```

Para que las pantallas tengan datos, arranca también `opify-backend` (puerto 8080).

| Comando | Qué hace |
|---|---|
| `npm start` | Servidor de desarrollo con `environment.development.ts` |
| `npm run build` | Build de producción con `environment.ts` |
| `npm test` | Tests unitarios (Vitest) |

## Entornos

- `src/environments/environment.development.ts` → `ng serve` (API en `http://localhost:8080`).
- `src/environments/environment.ts` → `ng build` (producción). Falta poner la URL real de la API.

Usad siempre `environment.apiUrl` en los servicios, nunca la URL escrita a mano.

## Estructura

```
src/app
├── core/
│   ├── models/        Interfaces de la API (espejo de los DTOs del back)
│   ├── guards/        authGuard y roleGuard (de momento dejan pasar a todos)
│   └── interceptors/  jwtInterceptor (de momento no añade el token)
├── pages/
│   └── pendiente/     Página de relleno para las rutas aún sin pantalla
├── app.routes.ts      Todas las rutas por rol, sacadas del Figma (U1–U11, A1–A17)
└── app.config.ts      HttpClient + interceptor + router con input binding
```

## Cómo añadir una pantalla

1. Crea el componente en `src/app/pages/<zona>/<nombre>/` (por ejemplo `pages/user/catalogo`).
2. En `app.routes.ts`, cambia el `loadComponent` de su ruta para que cargue tu componente.
3. Crea o amplía el servicio que llama a la API usando las interfaces de `core/models`.
4. Los formularios, con **Reactive Forms**.

## Contrato con la API

Las interfaces de `core/models` copian los DTOs descritos en `optify-backend/docs/API.md`.
Si un DTO cambia en el back, se cambia aquí en la misma tarea.

## Primeras issues del front

- Registro + login + JWT de punta a punta: endpoints `/auth/*` en el back, `AuthService`, y completar `jwtInterceptor`, `authGuard` y `roleGuard`. Hoy la API no pide token.
- Layouts con menú para USER y para ADMIN.
- Una issue por pantalla (U1–U11, A1–A17), haciendo también su endpoint en el back.

## Flujo de trabajo

1. Cada funcionalidad es una **issue**.
2. Rama desde `develop`: `feature/<n-issue>-descripcion-corta`.
3. Pull request a `develop` con **2 aprobaciones** del equipo.
4. Para entregar: merge de `develop` a `main` y tag `v1.0`.

La carpeta [`ia/`](ia/) guarda las exportaciones de las conversaciones con IA de cada miembro.
