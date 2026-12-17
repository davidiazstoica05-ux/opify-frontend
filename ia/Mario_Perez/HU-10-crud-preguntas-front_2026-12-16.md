# HU-10 · Front del banco de preguntas - 16/12/2026

Conversación de trabajo para el front de la HU-10 (issue #13 del front): servicio `Preguntas` y pantallas
A6 (banco), A7 (detalle), A8 (crear y editar) y A9 (diálogo de borrado).
Las preguntas del alumno van literales; las respuestas del asistente, resumidas.

---

**Mario:** Vamos con el frontend de la funcionalidad que acabamos de hacer

**Asistente:** Revisa los dos repos. El back está en `feature/HU-10-crud-preguntas` con el CRUD completo; el
front local está en `main`, pero `develop` ya tiene la base común de la HU-01 (paginador, diálogo de borrado,
avisos, errores de campo, layout). La rama del front tiene que salir de `develop`.

**Mario:** no se que estas haciendo

**Asistente:** Explica que estaba preparando el front de la HU-10 y da los comandos para crear la rama
`feature/HU-10-crud-preguntas-front` desde `develop` y ejecutar `npm install` (develop añade `@angular/cdk`
y `@lucide/angular`). Avisa de que `AGENTS.md` pide no escribir código sin pedirlo explícitamente.

**Mario:** quiero que me digas que hacer. Que me expliques la situacion y como empezar el frontend del banco de preguntas del admin. Mira el repo y todo lo necesario para informarme

**Asistente:** Resume la situación:
- Back: la PR del `GET /preguntas` está abierta y la del CRUD aún no; para programar el front basta con
  arrancar el back desde la rama del CRUD.
- Front: piezas reutilizables de la HU-01 (`Paginador`, `ConfirmarBorrado`, `Avisos`, `mensajeDeError`,
  `aplicarErroresDeCampo`, `ErrorCampo`, estilos globales) y las 4 rutas de preguntas ya creadas con `Pendiente`.
- API: `GET /preguntas?page=&texto=`, `GET /{id}`, `POST` (400 si ninguna correcta), `PUT` (409 si ya se ha
  contestado) y `DELETE` (409 si está en un test o ya se ha contestado).

Plan: rama, arrancar back y front, servicio, A6 con el borrado (A9), A7 y por último A8 con `FormArray`.

**Mario:** (error al ejecutar los comandos: `bash: cd: C:Usersperez.acmar25_trianaopify-frontend: No such file or directory`)

**Asistente:** En Git Bash las barras `\` de Windows se pierden; usar `cd ~/opify-frontend`.

**Mario:** continuamos

**Asistente:** Comprueba que la rama está creada desde `develop` y las dependencias instaladas. Paso 1: el
servicio `src/app/core/services/preguntas.ts` (`npx ng g s core/services/preguntas`), con un método por
endpoint que devuelve un `Observable`; la pantalla es la que hace el `subscribe`.

**Mario:** es angular eh

**Asistente:** Confirma que todo es Angular (`HttpClient`, `inject`, `HttpParams`, `Observable`) y enseña la
estructura con el método `obtener` hecho.

**Mario:** Actua como profesor de 2DAM en angular. Dime como quedarian los crud en el service. Lo quiero bien explicado y sin complejidad en el codigo. No lo modifiques tú. Quiero que me propongas un codigo y en cuanto yo te dé el visto bueno, ya lo hagas tu

**Asistente:** Propone el servicio completo y lo explica: `providedIn: 'root'`, URL desde `environment`,
equivalencia de cada método con el `@GetMapping`, `@PostMapping`... del controller, el tipo entre `< >`,
por qué `HttpParams` se reasigna y por qué el servicio devuelve `Observable` y no hace `subscribe`.

**Mario:** Giro de guion un momento y ahora seguimos. Tu tienes acceso a ver el estado del repo remoto?

**Asistente:** Puede ver código, ramas y commits; no las issues ni las PR en ese momento.

**Mario:** Quiero que tengas acceso completo al repo

**Asistente:** Consigue acceso a los dos repos y lee la issue #13 del front (checklist: `PreguntaService`;
A6 y A7; A8 con `FormArray` y A9) y la del back (completa). Única PR abierta: la del `GET /preguntas`.
Avisa de que el repo del back se llama ahora `opify-backend` y de que no hará push ni commits.

**Mario:** page que es

**Asistente:** Es el número de página que se pide al back, empezando en 0 (`Pageable` de Spring). El back
devuelve un `PageResponse` con `content` y los datos para el paginador. Al buscar se vuelve a la página 0.

**Mario:** y enviroment

**Asistente:** Es la configuración que cambia según el entorno: `environment.development.ts` con
`http://localhost:8080` para `npm start` y `environment.ts` para el build (`fileReplacements` en
`angular.json`). Es la misma idea que los perfiles `dev` y `prod` de Spring.

**Mario:** pero no entiendo a que estas llamando

**Asistente:** El servicio llama al `PreguntaController` del back por HTTP, igual que Postman. Tabla con cada
método del servicio, la petición que sale y el método del controller que se ejecuta; hay que tener los dos
proyectos arrancados.

**Mario:** aa vale. pues pon tu el codigo

**Asistente:** Crea `preguntas.ts` y añade `provideHttpClient()` al `preguntas.spec.ts` generado para que el
test no falle en el CI.

**Mario:** Si

**Asistente:** Propone la A6 con buscador, tabla, paginador y borrado con `ConfirmarBorrado` (`filter` y
`switchMap`).

**Mario:** por que no has podido ver el figma

**Asistente:** No hay enlace ni capturas en los repos; pide el enlace del frame o capturas.

**Mario:** no entiendo muy bien el codigo, se puede hacer de forma mas sencilla?

**Asistente:** Versión sencilla: sin `pipe`, sin `FormControl` y sin iconos; el borrado son dos `subscribe`
seguidos (diálogo y API). Explica por qué `pagina` es un `signal` (en Angular 22 la pantalla se repinta al
hacer `.set()`) y qué es `#caja` en el input.

**Mario:** Tienes acceso total al repo? A las issues y todo?

**Asistente:** Código, issues y PR sí; el kanban de GitHub Projects no.

**Mario:** Vale he ententido el codigo del service y html, hazlo

**Asistente:** Crea la A6 (`pages/admin/banco-preguntas`) y cambia su `loadComponent` en `app.routes.ts`.

**Mario:** Como seguimos, va todo bien

**Asistente:** Propone la A7: el `id` de la URL llega como `input` gracias a `withComponentInputBinding()`,
se pide la pregunta al back y se pintan enunciado, opciones (con la correcta en verde) y explicación.

**Mario:** todo en la misma rama verdad?

**Asistente:** Sí: una HU, una rama y una PR a `develop` con `Closes #13`, con un commit por pantalla.

**Mario:** si tienes el id de la pregunta para que quieres la pregunta declarada dsp

**Asistente:** El `id` es solo el número de la URL; los datos (enunciado, opciones...) hay que pedírselos al
back con ese `id`, igual que `findById` en el back.

**Mario:** español

**Asistente:** Repite la explicación en español.

**Mario:** no entiendo esto (la función `letra()` con `String.fromCharCode`)

**Asistente:** Explica la tabla ASCII y propone una alternativa con un texto `'ABCDEFGHIJ'`.

**Mario:** no lo entiendo bien

**Asistente:** Propone no usar ninguna función: `<ol type="A">` hace que el navegador ponga A, B, C... a
cada `<li>`.

**Mario:** si

**Asistente:** Crea la A7 (`pages/admin/detalle-pregunta`) y cambia su `loadComponent`.

**Mario:** como la la letra en el html

**Asistente:** No se escribe: la pone el navegador por el `type="A"` del `<ol>`; el `@for` crea un `<li>`
por opción y cada uno recibe la letra siguiente.

**Mario:** vale continuamos

**Asistente:** Propone la A8: un solo componente para crear y editar, formulario con la forma de
`PreguntaRequest` y `FormArray` para las opciones.

**Mario:** no hagas el codigo asi tan complejo. next no se lo que es, push tampoco...

**Asistente:** `next` es "cuando el back responde bien" y `push` es "añadir al final de la lista" (como
`add()` en Java). La issue pide `FormArray`, así que la lista dinámica se queda, pero simplifica: sin
comprobación previa de la opción correcta (lo hace el back con 400), errores siempre en el aviso y un `if`
normal para elegir entre `editar` y `crear`.

**Mario:** hazlo

**Asistente:** Crea la A8 (`pages/admin/formulario-pregunta`) y la conecta a `preguntas/nueva` y
`preguntas/:id/editar`. Las cuatro pantallas compilan, plantillas incluidas.

**Mario:** ya lo que quedaria es exportar la conversacion y el commit no?

**Asistente:** Exporta esta conversación a `ia/Mario_Perez` del front y da los comandos de los commits.
