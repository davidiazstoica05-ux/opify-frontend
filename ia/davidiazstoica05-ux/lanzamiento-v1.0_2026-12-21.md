# Lanzamiento v1.0 y READMEs · 21/12/2026

Asistente: Claude (Claude Code, hilo del proyecto opify). Alumno: davi (`davidiazstoica05-ux`).

## Petición

> Vamos a lanzar la v1.0 ya, o sea, mergear de develop a main. Revisa que todo esté bien y crea los README para
> el back y el front. Ten en cuenta que tenemos dos entornos diferentes: déjalo lo bastante claro para cualquier
> persona que quiera probar nuestra app.

## Introducción y plan (lo que explicó la IA)

- Lanzar = README actualizados + PR `develop → main` en cada repo + tag `v1.0` sobre `main` (lo pide el guion).
- El ruleset de `main` exige el job `build` en verde, 2 aprobaciones (nunca el autor) y solo permite *merge commit*.
- Dos entornos: **dev** (`./mvnw spring-boot:run` + `npm start`, H2 en memoria y `DataSeed`) y **prod**
  (`docker compose up --build` desde el back: PostgreSQL + back `prod` + front con nginx, BD limpia con solo `admin`,
  demo opcional con `CARGA_DEMO=true`).
- Plan: 1) revisar develop y probar los dos entornos, 2) README + este log en una PR a `develop` por repo,
  3) con las 2 aprobaciones, PR `develop → main`, 4) tras el merge, tag `v1.0` y cerrar issues ya hechas.
  No se mergea nada sin las aprobaciones del equipo.

## Revisión de develop (solo lectura)

- CI verde en la punta de `develop`: back `260e3e0`, front `4b6a889`. Sin PRs abiertas.
- `develop` va por delante de `main`: 14 commits en el back y 19 en el front.
- Issues abiertas: back #8 (favoritos) y #35 (filtro por tamaño) ya están hechas y se pueden cerrar; #17 (HU-14
  entrega) se cierra con el tag; búsqueda avanzada (back #37, front #36) sin empezar: queda fuera de la v1.0.
- Ninguna ruta del front usa ya la página `Pendiente`.

## Prueba real de los dos entornos

- **Prod (Docker Compose)**: con un `.env` de prueba y `CARGA_DEMO=true` arrancan `db` (healthy), `back` y `front`.
  Log: `CargaInicial: creado el usuario admin` y `CargaDemo: cargados 8 etiquetas, 32 preguntas y 6 tests`.
  A través de nginx: `/` y `/app/tests` → 200 (fallback a `index.html`); login de `admin`, `user` y `lucia` → token;
  `/api/tests` → 200; `/api/admin/resumen` → 200 con admin y 403 con user; sin token → 401; `admin/admin1234` → 401
  (no existe en prod). Tras reiniciar el back no se duplica nada (`ya hay un administrador`, `la BD ya tiene preguntas`).
  - Nota: en el entorno de la IA el `mvn dependency:go-offline` dentro de Docker falla por el certificado del
    proxy del sandbox (no es un fallo del repo); se probó con las mismas imágenes base y el `.jar`/`dist` compilados fuera.
- **Dev**: el `.jar` sin perfil arranca con `dev`; `admin/admin1234` → 200, `/h2-console` → 200 y CORS permite
  `http://localhost:4200`.

## Decisiones

- README del back: tabla "Dos entornos: ¿cuál uso?" al principio, una sección completa por entorno (requisitos,
  arranque, usuarios, variables del `.env`, parar/borrar datos, cómo encaja nginx/back/db, problemas típicos) y tests.
- README del front: misma tabla comparativa, desarrollo con `npm start` + back, y producción remitiendo al
  `docker-compose.yml` del back; explica `environment*.ts`, el `Dockerfile` y `nginx.conf`.
- Corregido lo anticuado: nombre `optify-backend` → `opify-backend`, "1 aprobación" → 2, la demo tiene 6 tests (no 4),
  estructura del front con todas las pantallas.
- No se toca código de la app.
