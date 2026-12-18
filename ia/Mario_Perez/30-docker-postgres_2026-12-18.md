# Issue #30 · Dockerfile del front con nginx - 18/12/2026

Parte front de la issue #30 del back (Docker Compose y PostgreSQL). La conversación completa está en
`ia/Mario_Perez/30-docker-postgres_2026-12-18.md` del back. Las preguntas del alumno van literales;
las respuestas del asistente, resumidas.

---

**Mario:** Ya lo tengo, antes de cambiar nada, dime y explicame lo que vas a hacer

**Asistente:** En producción Angular no se sirve con `ng serve`: `ng build` genera ficheros estáticos
que sirve nginx. Propone:
- `Dockerfile` en dos etapas: Node 22 (`npm ci` + `npm run build`) y nginx sin root en el 8080.
- `nginx.conf`: cualquier ruta que no sea un fichero devuelve `index.html` (si no, recargar en
  `/app/tests` da 404) y `/api/...` se reenvía al servicio `back` quitando el prefijo.
- `.dockerignore` (sobre todo `node_modules`).
- `apiUrl: '/api'` en `environment.ts`: mismo origen, sin CORS. `npm start` sigue usando
  `environment.development.ts`. Es un fichero de la base común (HU-01): se avisa en el PR.

El front solo se puede probar con el `docker-compose.yml` del back, porque nginx necesita el servicio
`back` al arrancar.

**Mario:** Sí

**Asistente:** Crea los cuatro cambios. `docker build -t opify-front .` compila sin errores.

**Mario:** sale el login / si todo bien

**Asistente:** Con `docker compose up --build` en el back: el login carga en `http://localhost`,
recargar en `/login` no da 404 y el login responde "usuario o contraseña incorrectos", así que el
proxy `/api` llega al back.

---

## Continuación: prueba completa con datos iniciales

**Asistente:** Con la carga inicial del back (paso 2) se prueba la app completa en Docker desde el
navegador: login de `admin` y `user`, 4 tests y 32 preguntas, un test completo que aparece en el
historial y recarga en `/app/tests` sin 404. Tras `docker compose down` y `up`, no se duplica nada.
