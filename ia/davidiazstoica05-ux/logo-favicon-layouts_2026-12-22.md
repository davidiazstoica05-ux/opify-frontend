# Logo, favicon y layouts (front)

- Autor: David (`davidiazstoica05-ux`)
- Fecha: 2026-12-22
- Herramienta: Claude Code (exportación de la conversación; las salidas de las herramientas se omiten)

---

## 🧑 David

reemplaza el logo actual en login por la imagen que encuentras en el favIcon

<details><summary>Acciones de la IA (3)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend && ls public src/assets 2>/dev/null; grep -rniE "logo" src --include=*.tsx --include=*.jsx --include=*.ts --include=*.vue --include=*.html -l`
- **Bash** `ls src/app/pages src/app/pages/auth 2>/dev/null; find src -ipath "*login*" -type f;`
- **Bash** `cat src/app/pages/login/login.html; grep -n -iE "logo|brand" -A8 src/app/pages/acceso-formulario.scss | head -60; grep -n "favIcon\|assets" angular.json src/index.html`

</details>

## 🤖 Claude

The logo isn't in the login form; it must be in the auth layout.

<details><summary>Acciones de la IA (4)</summary>

- **Bash** `grep -n "login" src/app/app.routes.ts | head -5; ls src/app/layout src/app/layout/*; grep -rn -iE "logo|<svg|marca" src/app/layout --include=*.html --include=*.scss | head -20; sed -n 20,40p angular.j`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app/layout/acceso-layout && cat acceso-layout.html; grep -n -iE "logo|marca" -B1 -A10 acceso-layout.scss`
- **Read** `/home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/public/favIcon.png`
- **Bash** `python3 - <<'E' ⏎ h=open('acceso-layout.html').read() ⏎ h=h.replace('''  <div class="marca__logo"> ⏎     <span class="marca__logo-o" aria-hidden="true">o</span> ⏎     <span class="marca__logo-texto">o`

</details>

## 🤖 Claude

He sustituido el logo del login (el cuadrado con la "o" y el texto "opify") por la imagen de `favIcon.png`. No he arrancado la app, así que no lo he visto en el navegador.

El logo no está en el componente de login. Está en el panel verde de la izquierda, que comparten login y registro, así que el cambio se ve también en la pantalla de registro. He tocado dos ficheros:
- [acceso-layout.html](opify-frontend/src/app/layout/acceso-layout/acceso-layout.html): ahora lleva un `<img src="favIcon.png">` con su `alt`.
- [acceso-layout.scss](opify-frontend/src/app/layout/acceso-layout/acceso-layout.scss): la imagen mide 160×160 px y tiene las esquinas redondeadas. He quitado los estilos del cuadrado con la "o" y del texto.

La imagen tiene un fondo gris texturado, no transparente. Sobre el panel verde se verá como un cuadrado gris. Además el propio PNG ya incluye el texto "OPIFY", por eso he quitado el texto aparte. Si lo ves mal, lo mejor es una versión del logo con fondo transparente. Si me dices que la prefieres, la pongo en lugar de esta.

## 🧑 David

favicon esta bien puesto ¿Debería de funcionar?

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend && grep -n -i "icon\|<base\|<title" src/index.html; ls public`

</details>

## 🤖 Claude

No, el favicon de la pestaña no está bien puesto y no va a funcionar. En [index.html:8](opify-frontend/src/index.html#L8) el `<link>` apunta a `favicon.ico`, pero ese fichero ya no existe en `public/`. Allí solo queda `favIcon.png`. Por eso la pestaña no mostrará tu imagen.

La solución es cambiar esa línea por:

```html
<link rel="icon" type="image/png" href="favIcon.png" />
```

Fíjate también en las mayúsculas: el fichero se llama `favIcon.png` con la "I" mayúscula. En Linux o en un servidor de producción `favicon.png` no lo encontraría.

Mi cambio del logo del login sí funciona. Ahí uso `src="favIcon.png"` con las mayúsculas correctas, y Angular copia `public/` a la raíz del sitio.

¿Quieres que cambie la línea del `<link>` en `index.html`?

## 🧑 David

sí, cámbialo

<details><summary>Acciones de la IA (1)</summary>

- **Edit** `/home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/index.html`

</details>

## 🤖 Claude

He cambiado el `<link>` de [index.html:8](opify-frontend/src/index.html#L8) para que apunte a `favIcon.png` con `type="image/png"`. No he arrancado la app para comprobarlo.

Si no ves el icono nuevo al recargar, fuerza la recarga con Ctrl+Shift+R. Los navegadores guardan el favicon en caché y a veces tardan en cambiarlo.

## 🧑 David

cambia la posicion del logo a laderecha

<details><summary>Acciones de la IA (1)</summary>

- **Edit** `/home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app/layout/acceso-layout/acceso-layout.scss`

</details>

## 🤖 Claude

He movido el logo al borde derecho del panel verde con `justify-content: flex-end` en [acceso-layout.scss](opify-frontend/src/app/layout/acceso-layout/acceso-layout.scss). No lo he visto en el navegador.

Entendí "a la derecha" como dentro del panel verde. Si querías el logo en la zona del formulario, o centrado, dímelo y lo cambio.

## 🧑 David

en la parte blanca

<details><summary>Acciones de la IA (3)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app/layout/acceso-layout && grep -n "formulario" -B1 -A12 acceso-layout.scss`
- **Bash** `python3 - <<'E' ⏎ h=open('acceso-layout.html').read() ⏎ h=h.replace('''  <div class="marca__logo"> ⏎     <img class="marca__logo-img" src="favIcon.png" alt="Opify · Oposiciones Junta de Andalucía" /> `
- **Edit** `/home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app/layout/acceso-layout/acceso-layout.scss`

</details>

## 🤖 Claude

He movido el logo a la parte blanca, en la esquina superior derecha. No lo he visto en el navegador, así que conviene que lo compruebes.

- **HTML:** en [acceso-layout.html](opify-frontend/src/app/layout/acceso-layout/acceso-layout.html) la imagen ya no está en el panel verde. Ahora va dentro de la zona del formulario.
- **Estilos:** en [acceso-layout.scss](opify-frontend/src/app/layout/acceso-layout/acceso-layout.scss) el logo mide 120×120 px y está colocado en la esquina con posición absoluta. Al quitarlo del panel verde, el texto de ese panel habría quedado pegado arriba. Le he añadido `margin-block: auto` para que siga centrado en vertical.
- **Móvil:** en pantallas estrechas el panel verde se oculta, pero el logo está en la zona blanca y se seguirá viendo. Si ahí tapa el formulario, hay que reducirlo.

Si lo prefieres centrado encima del formulario en vez de en la esquina, dímelo y lo cambio.

## 🧑 David

reemplaza el del layout por el neuvo

<details><summary>Acciones de la IA (2)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app/layout/main-layout && cat main-layout.html | head -40; grep -n -iE "logo|marca" -B1 -A12 main-layout.scss`
- **Bash** `python3 - <<'E' ⏎ h=open('main-layout.html').read() ⏎ h=h.replace('''    <span class="sidebar__logo-marca" aria-hidden="true">o</span> ⏎     <span class="sidebar__logo-texto">opify</span> ⏎ ''','''   `

</details>

## 🤖 Claude

He puesto la imagen nueva en el logo del layout principal, el menú lateral que ven los usuarios y los admins. No lo he visto en el navegador.

- **HTML:** en [main-layout.html](opify-frontend/src/app/layout/main-layout/main-layout.html) he quitado el cuadrado con la "o" y el texto "opify". Los he sustituido por `<img src="favIcon.png">`. La etiqueta ADMIN sigue donde estaba.
- **Estilos:** en [main-layout.scss](opify-frontend/src/app/layout/main-layout/main-layout.scss) la imagen mide 96×96 px, con las esquinas redondeadas. Los estilos antiguos del cuadrado y del texto ya no los usa nadie, así que los he borrado.

Como el menú lateral es oscuro, la imagen se verá como un cuadrado gris con fondo texturado. Una versión del logo con fondo transparente quedaría mejor en el menú y en el login.

Entendí "el del layout" como el menú lateral, porque el layout del login ya lo cambiamos. Si te referías a otro sitio, dímelo.

## 🧑 David

prueba con el layout el logo1

<details><summary>Acciones de la IA (5)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend && find . -path ./node_modules -prune -o -iname "logo*" -print; ls public src/assets 2>/dev/null`
- **Read** `/home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/img/logo1.png`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend && cp img/logo1.png public/logo1.png && sed -i 's|src="favIcon.png"|src="logo1.png"|' src/app/layout/acceso-layout/acceso-layout.html && grep`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend && grep -n "img" src/app/layout/acceso-layout/acceso-layout.html; ls public`
- **Bash** `sed -i 's|src=""|src="logo1.png"|' src/app/layout/acceso-layout/acceso-layout.html && grep -n "img" src/app/layout/acceso-layout/acceso-layout.html`

</details>

## 🤖 Claude

Estoy poniendo el logo1 en el layout del login. Ya está hecho.

- **Imagen:** `logo1.png` estaba en `opify-frontend/img/`, una carpeta que Angular no publica. La he copiado a `public/logo1.png`.
- **Layout:** en [acceso-layout.html:24](opify-frontend/src/app/layout/acceso-layout/acceso-layout.html#L24) el `<img>` del logo ahora usa `src="logo1.png"`. Antes tenía el `src` vacío, supongo que porque lo tocaste tú en el IDE.

No he arrancado la app, así que no lo he visto. Este logo es un cuadrado verde con esquinas redondeadas y un borde gris alrededor. Si se nota el borde gris sobre el fondo blanco, lo recorto con CSS o pruebo con `logo2` y `logo3`.

He usado el layout del login, que es el que tenías abierto. No he tocado el menú lateral, que sigue con `favIcon.png`. Si querías probarlo ahí, dímelo.

## 🧑 David

prueba con logo2 ahora

<details><summary>Acciones de la IA (2)</summary>

- **Bash** `cp img/logo2.png public/logo2.png && sed -i 's|src="logo1.png"|src="logo2.png"|' src/app/layout/acceso-layout/acceso-layout.html && grep -n "<img" src/app/layout/acceso-layout/acceso-layout.html`
- **Read** `/home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/img/logo2.png`

</details>

## 🤖 Claude

He puesto `logo2` en el layout del login. No lo he visto en el navegador.

- Copié `img/logo2.png` a `public/logo2.png`.
- En [acceso-layout.html:24](opify-frontend/src/app/layout/acceso-layout/acceso-layout.html#L24) el `<img>` ahora usa `src="logo2.png"`.

Este logo es solo el símbolo: la "A" con el libro y el check, sin el texto "OPIFY". Sigue teniendo el fondo gris texturado, así que se verá como un cuadrado gris sobre el blanco.

Como este logo es más simple que el anterior, se lee bien a tamaño pequeño. Si quieres, pruebo ahora con `logo3`.

## 🧑 David

cuando arranco la app en produccion no funciona pero en dev si Porquie¿?

<details><summary>Acciones de la IA (4)</summary>

- **Bash** `ls; cat package.json | grep -A12 '"scripts"'; ls src/environments 2>/dev/null; grep -rn "localhost\|apiUrl\|environment" src --include=*.ts -l | head; ls proxy* 2>/dev/null; sed -n 38,80p angular.json`
- **Bash** `cat src/environments/*.ts nginx.conf Dockerfile; ls ..; cat ../docker-compose* 2>/dev/null | head -50`
- **Bash** `npm run build 2>&1 | tail -30; ls ../optify-backend | head -30; grep -rn "CorsConfig\|allowedOrigins\|cors" ../optify-backend/src/main --include=*.java -il | head`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend && cat docker-compose.yml; ls src/main/resources; grep -n -i "cors" -A12 src/main/java/com/salesianostriana/dam/opify/security/SecurityConfig`

</details>

## 🤖 Claude

No sé qué falla exactamente, así que no puedo darte una causa segura. Lo que sí he comprobado es que `npm run build` compila bien. Solo salen avisos de tamaño de SCSS, que no rompen nada. El fallo está en tiempo de ejecución, y entre dev y prod cambian estas cosas:

1. **La URL de la API.**
   - En dev, [environment.development.ts](opify-frontend/src/environments/environment.development.ts) apunta a `http://localhost:8080`.
   - En prod, [environment.ts](opify-frontend/src/environments/environment.ts) usa `/api`, una ruta relativa.
   - Esa ruta solo funciona si delante hay nginx, que reenvía `/api/` al contenedor `back` ([nginx.conf](opify-frontend/nginx.conf)).
   - Si abres `dist/` con otro servidor, como `npx serve` o `ng serve -c production`, `/api` no existe. El login falla con 404 o recibe HTML en vez de JSON.
   - La forma correcta de arrancar prod es `docker compose up --build`, desde `optify-backend`.

2. **Los usuarios de prueba.**
   - `user/user1234` y `admin/admin1234` son del perfil dev (`DataSeed`).
   - En prod la base de datos arranca vacía, solo con el admin que crea `CargaInicial` con tu `ADMIN_PASSWORD`.
   - El usuario demo solo existe con `CARGA_DEMO=true` en el `.env`.
   - Si "no funciona" es que el login da credenciales incorrectas, probablemente es esto.

3. **El archivo `.env`.** `ADMIN_PASSWORD`, `JWT_SECRET`, `DB_USER` y `DB_PASSWORD` son obligatorias. Si falta alguna, el back no arranca y nginx devuelve 502.

4. **CORS.** Con nginx no debería aplicar, porque el navegador llama al mismo origen. Si sirves el front por otro puerto o dominio, hay que poner ese origen en `CORS_ORIGINS`. Por defecto solo admite `http://localhost:4200`.

5. **Las imágenes.** Los logos están en `public/`, así que se copian al build y funcionan. Los que están en la carpeta `img/` no se publican.

¿Qué ves exactamente: pantalla en blanco, error al hacer login, 502 o algo del logo? ¿Y cómo lo arrancas en producción? Con eso te digo cuál de estas causas es.

## 🧑 David

`/model default`

## 🧑 David

_Set model to `claude-opus-5-5`_

## 🤖 Claude

Las dos pantallas fallan al cargar datos y el back devuelve 500, así que el error está en el servidor y no en el front. Voy a revisar qué consultas hacen esas pantallas.

<details><summary>Acciones de la IA (2)</summary>

- **Bash** `grep -rn "@Query" -A6 src/main/java | head -120`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app && grep -n "inject(\|\.listar\|\.obtener\|this\.[a-zA-Z]*Service\.\|\.get" pages/admin/banco-preguntas/banco-preguntas.ts pages/admin`

</details>

## 🤖 Claude

Las dos pantallas llaman a `GET /preguntas`. Miro cómo filtra el back.

<details><summary>Acciones de la IA (3)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend/src/main/java/com/salesianostriana/dam/opify && grep -rln "Specification" . ; grep -rn "class PreguntaSpec\|Pregunta.*Specification" -l . | h`
- **Read** `/home/daviddiaz/Proyectos/repo-proyectos/optify-backend/src/main/java/com/salesianostriana/dam/opify/repository/PreguntaSpecs.java`
- **Bash** `grep -n "PreguntaSpecs\|findAll\|Sort\|Pageable" service/PreguntaService.java | head; grep -rn "class Pregunta\b" -A40 model/Pregunta.java | grep -n "@\|private" | head -30`

</details>

## 🤖 Claude

Antes de adivinar, miro el log del back, que dirá la excepción exacta.

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend && docker compose ps 2>&1 | head; docker compose logs back --no-color 2>&1 | grep -iE "ERROR|Exception|Caused by" | tail -20`

</details>

## 🤖 Claude

El log lo deja claro: PostgreSQL no tiene la columna `fecha_actualizacion` en la tabla `pregunta`. Miro por qué no la creó `ddl-auto=update`.

<details><summary>Acciones de la IA (2)</summary>

- **Bash** `docker compose logs back --no-color 2>&1 | grep -iE "GenerationTarget|alter table|ddl|HHH0003|Started|profile" | head -20; grep -rn "ddl-auto\|hibernate" src/main/resources/application.properties; doc`
- **Bash** `docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d opify -tAc "select (select count(*) from pregunta) preguntas, (select count(*) from test) tests, (select count(*) from usuario) usuarios, (`

</details>

## 🤖 Claude

El error 500 no viene del front ni del logo. Es la base de datos PostgreSQL de producción, que tiene la tabla `pregunta` desactualizada.

**Qué pasa**

1. El volumen de Docker `opify-datos` se creó hace 3 días, con una versión antigua del modelo. Entonces `Pregunta` no tenía los campos `tema` ni `fechaActualizacion`.
2. Con `ddl-auto=update`, Hibernate intenta añadir esas columnas al arrancar con `alter table pregunta add column fecha_actualizacion ... not null`. Lo ves en el log del back.
3. PostgreSQL lo rechaza porque la tabla ya tiene 1 pregunta. Una columna `NOT NULL` nueva no tiene valor para esa fila. El error es: *"column fecha_actualizacion contains null values"*.
4. Hibernate solo deja un aviso y arranca igual. Las dos columnas nunca se crean.
5. Cada `GET /preguntas` pide `fecha_actualizacion`, PostgreSQL responde *"column does not exist"* y el back devuelve 500. Por eso fallan el banco de preguntas y "Nuevo test": los dos piden la lista de preguntas.

**Por qué en dev sí funciona:** H2 se borra y se vuelve a crear en cada arranque, así que la tabla siempre coincide con el modelo actual.

**Cómo arreglarlo.** Ahora mismo la base de datos tiene 1 pregunta, 1 test, 4 usuarios y 1 realización. Hay dos opciones:

- **A. Recrear la base de datos (lo que te recomiendo).**
  - Desde `optify-backend`: `docker compose down -v` y después `docker compose up --build`.
  - El `-v` borra el volumen y esos datos se pierden para siempre. Al arrancar, el back crea las tablas con el modelo actual, el admin con tu `ADMIN_PASSWORD` y, con `CARGA_DEMO=true`, los datos de ejemplo.
  - Para la entrega de mañana es lo más limpio.
- **B. Migrar a mano con SQL y conservar los datos.**
  - Para cada columna: añadirla sin `NOT NULL`, rellenar la fila que ya existe (por ejemplo, `fecha_actualizacion = now()` y `tema = 'TEMA_1'`) y después ponerle `NOT NULL`.
  - Conserva lo que hay, pero puede que falten más columnas en otras tablas. Habría que revisar todo el log.

Para el futuro: `ddl-auto=update` no sirve para añadir columnas obligatorias a tablas con datos. El comentario de [application-prod.properties](optify-backend/src/main/resources/application-prod.properties) ya lo apunta: la solución a largo plazo es Flyway.

Todavía no he tocado nada. ¿Ejecuto `docker compose down -v` y `docker compose up --build` en optify-backend, sabiendo que borra todos los datos de la base de datos de producción?
