# Mejora #37 · Búsqueda avanzada del banco de preguntas (back y front)

- Autor: David (`davidiazstoica05-ux`)
- Fecha: 2026-12-21
- Herramienta: Claude Code (exportación de la conversación; las salidas de las herramientas se omiten)

---

## 🧑 David

Toma el rol de un profesional de Spring Boot en consultas. 
Vamos a mejorar el filtro del banco de preguntas, en la issue #37 esta toda la información que necesitas. 
Lee la issue, explicame lo que has entendido, si hay algo que no has entendido no te lo inventes y preguntamelo. 
Una vez hayas entendido todo crearas un plan, el cual yo tendré que aceptar. 
Haras el backend primero y luego el frontend, el frontend no comenzará hasta que yo de luz verde

## 🤖 Claude

Voy a leer la issue #37 y explorar el código.

<details><summary>Acciones de la IA (4)</summary>

- **Bash** `ls && for d in */; do (cd "$d" && git remote get-url origin 2>/dev/null && echo "  <- $d"); done`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend && gh issue view 37 --comments 2>&1 | head -200; echo ---; cd ../opify-frontend && gh issue view 37 2>&1 | head -20`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend && gh issue view 37 --repo davidiazstoica05-ux/opify-backend --comments; echo "exit=$?"; gh issue list --repo davidiazstoica05-ux/opify-backe`
- **Bash** `gh issue view 37 --repo davidiazstoica05-ux/opify-backend --json title,body,comments,labels | cat; echo; gh issue list --repo davidiazstoica05-ux/opify-frontend --state all --limit 15 | cat`

</details>

## 🤖 Claude

Ahora exploro el backend: modelo, repositorio, servicio, controlador, seed y tests.

<details><summary>Acciones de la IA (6)</summary>

- **Bash** `git status -sb | head -5 && git branch -a | head -20 && find src -type f | sort && ls docs 2>/dev/null; cat CLAUDE.md 2>/dev/null | head -100`
- **Bash** `git fetch -q && git log --oneline -1 origin/develop && git log --oneline -1 develop && cat AGENTS.md; cd src/main/java/com/salesianostriana/dam/opify && cat model/Pregunta.java model/Opcion.java model`
- **Bash** `cat repository/PreguntaRepository.java repository/TestPreguntaRepository.java repository/TestRepository.java service/PreguntaService.java controller/PreguntaController.java dto/pregunta/*.java dto/com`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend && cat src/main/resources/application*.properties; wc -l src/main/java/com/salesianostriana/dam/opify/config/*.java src/main/resources/carga-`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend/src/main/java/com/salesianostriana/dam/opify/config && cat DataSeed.java CargaInicial.java CargaDemo.java`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend && grep -n -i "pregunta\|## \|sort" docs/API.md | head -80; echo ----; grep -n -i "sort\|Pageable\|PeticionIncorrecta" src/main/java/com/sale`

</details>

## 🤖 Claude

Ya he leído la issue y el código del backend; ahora reviso cómo usa el front `GET /preguntas` para no romper nada.

<details><summary>Acciones de la IA (3)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend && git log --oneline -1 && grep -rn "preguntas" src/app --include=*.ts | grep -i "http\|params\|texto\|url" | head -20; cat src/app/core/mode`
- **Bash** `grep -rn "preguntas" src/app | grep -v "\.html:" | grep -i "http\|param\|texto\|api" | head -20`
- **Bash** `sed -n 1,40p src/app/core/services/preguntas.ts`

</details>

## 🤖 Claude

He leído la issue #37 del back (y que la parte de front es opify-frontend#36), el modelo, `PreguntaService`/`Controller`/`Repository`, `DataSeed`, `CargaDemo`, `docs/API.md` y cómo usa el front `GET /preguntas`.

## Lo que he entendido

**Objetivo:** como ADMIN quiero buscar, filtrar y ordenar el banco de preguntas (pantallas A6b–A6e). Ahora mismo `GET /preguntas` solo admite `?texto=` (busca sin tildes con `translate`) y la paginación.

**El modelo tiene que cambiar**, porque `Pregunta` solo guarda `enunciado`, `explicacion` y `opciones`:
- **`enum Tema`** con número y nombre (`TEMA_1(1, "La Constitución Española de 1978")`), obligatorio en `Pregunta`. Esto ya está decidido.
- **`fechaActualizacion`**, que se rellena sola al crear y al editar.
- **Etiquetas en la pregunta**: hoy `Etiqueta` solo se relaciona con `Test`. Falta por decidir.
- `GET /temas`, que devuelve el enum como DTO ordenado por número.

**La consulta:** todos los parámetros son opcionales y se pueden combinar (`q`, `tema`, `etiquetas`, `tipo`, `estado`, `minUsos`, `desde`/`hasta`, `sort`, `page`/`size`). Cada filtro sería una `Specification` en `PreguntaSpecs`. `vecesUsada` saldría de una subconsulta correlacionada, sin `JOIN` + `GROUP BY`. El `sort` solo aceptaría una lista cerrada de campos y cualquier otro daría 400. Los errores irían con Problem Details. Habría que evitar el N+1 y añadir índices.

**El contrato:** `PreguntaResponse` gana `tema`, `etiquetas`, `tipo`, `vecesUsada` y `fechaActualizacion`. Según la regla 6, el back, la interfaz del front y `API.md` cambian en la misma tanda, y hay que avisar a Mario porque esto toca HU-10 y HU-12.

## Cosas que he visto y que la issue no resuelve
1. **Prod con `ddl-auto=update`:** si añadimos la columna `tema NOT NULL` a una tabla `pregunta` que ya tiene filas, PostgreSQL da error y el back no arranca. Además, `carga-inicial.json` no tiene tema.
2. **No conozco el temario.** La issue solo nombra el Tema 1 y el `TEMA_5`, y no voy a inventarme los nombres.
3. **El front ya manda `?texto=`**, tanto en el banco como en el formulario de test (A4), y la issue pide `q`. Si cambio el nombre en el back, el front se rompe hasta que hagamos su parte.
4. **Búsqueda sin tildes:** el repo ya usa `translate(...)` en H2 y PostgreSQL (en tests, usuarios y preguntas). La issue recomienda una columna normalizada.

Para el **tipo** voy a usar la subconsulta, que es lo que recomienda la issue, salvo que me digas otra cosa.

<details><summary>Acciones de la IA (1)</summary>

- **AskUserQuestion** 

</details>

## 🤖 Claude

Antes de escribir el plan compruebo dos cosas: cómo se borra una etiqueta, que se verá afectado por la nueva relación, y la seguridad de `/temas`.

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend/src/main/java/com/salesianostriana/dam/opify && grep -n -B2 -A15 "void eliminar\|void borrar\|delete" service/EtiquetaService.java | head -40`

</details>

## 🤖 Claude

Ya tengo todo lo que necesito. Escribo el plan con el temario propuesto.

<details><summary>Acciones de la IA (3)</summary>

- **Write** `/home/daviddiaz/.claude/plans/toma-el-rol-de-lively-treehouse-of-4d123d84-4a5a-4fba-9801-352a12e1021e.md`
- **ToolSearch** 
- **ExitPlanMode** 

</details>

## 🤖 Claude

Empiezo con el backend: primero creo la rama.

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend && git status --short && git pull -q && git checkout -b feature/37-busqueda-avanzada-preguntas && ls ~/.m2/repository/org/springframework/dat`

</details>

## 🤖 Claude

Ahora el modelo: los enums nuevos y los cambios en `Pregunta` y `TestPregunta`.

<details><summary>Acciones de la IA (3)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend/src/main/java/com/salesianostriana/dam/opify/model && cat > Tema.java <<'EOF' ⏎ package com.salesianostriana.dam.opify.model; ⏎  ⏎ import lom`
- **Write** `/home/daviddiaz/Proyectos/repo-proyectos/optify-backend/src/main/java/com/salesianostriana/dam/opify/model/Pregunta.java`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend/src/main/java/com/salesianostriana/dam/opify/model && python3 - <<'EOF' ⏎ p='TestPregunta.java' ⏎ s=open(p).read() ⏎ s=s.replace('@Table(uniq`

</details>

## 🤖 Claude

Los errores del IDE son de antes de crear los enums, que se crearon a la vez. Ahora los DTO.

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend/src/main/java/com/salesianostriana/dam/opify/dto && mkdir -p tema && cat > tema/TemaResponse.java <<'EOF' ⏎ package com.salesianostriana.dam.`

</details>

## 🤖 Claude

Ahora el repositorio y las `Specification`. Antes compruebo la API de `Specification` en Spring Data JPA 4.

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `cd /tmp/claude-1000/s/686029489432/scratchpad 2>/dev/null || mkdir -p /tmp/claude-1000/s/686029489432/scratchpad && cd /tmp/claude-1000/s/686029489432/scratchpad; cd /home/daviddiaz/Proyectos/repo-pro`

</details>

## 🤖 Claude

`allOf` no acepta `null`, así que cuando un filtro no viene devuelvo `Specification.unrestricted()`. Escribo `PreguntaSpecs` y el repositorio.

<details><summary>Acciones de la IA (6)</summary>

- **Write** `/home/daviddiaz/Proyectos/repo-proyectos/optify-backend/src/main/java/com/salesianostriana/dam/opify/repository/PreguntaSpecs.java`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend/src/main/java/com/salesianostriana/dam/opify/repository && cat > PreguntaRepository.java <<'EOF' ⏎ package com.salesianostriana.dam.opify.rep`
- **Write** `/home/daviddiaz/Proyectos/repo-proyectos/optify-backend/src/main/java/com/salesianostriana/dam/opify/service/PreguntaService.java`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend/src/main/java/com/salesianostriana/dam/opify && python3 - <<'EOF' ⏎ p='controller/PreguntaController.java' ⏎ s=open(p).read() ⏎ s=s.replace('`
- **Bash** `python3 - <<'EOF' ⏎ p='service/EtiquetaService.java' ⏎ s=open(p).read() ⏎ s=s.replace('import com.salesianostriana.dam.opify.repository.EtiquetaRepository;','import com.salesianostriana.dam.opify.repo`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend/src/main/java/com/salesianostriana/dam/opify/config && python3 - <<'EOF' ⏎ p='DataSeed.java' ⏎ s=open(p).read() ⏎ temas={'p1':'TEMA_1','p2':'`

</details>

## 🤖 Claude

Ahora `carga-inicial.json` y `CargaDemo`. Miro las claves de las 32 preguntas para asignar a cada una su tema.

<details><summary>Acciones de la IA (5)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend/src/main/resources && python3 -c " ⏎ import json;d=json.load(open('carga-inicial.json')) ⏎ for p in d['preguntas']: print(p['clave'],'|',p['e`
- **Bash** `python3 - <<'EOF' ⏎ import re,json ⏎ p='carga-inicial.json' ⏎ s=open(p).read() ⏎ def tema(c): ⏎     if c=='ce-titulo-viii': return 'TEMA_2' ⏎     if c.startswith('ce-'): return 'TEMA_1' ⏎     if c in `
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend/src/main/java/com/salesianostriana/dam/opify/config && python3 - <<'EOF' ⏎ p='CargaDemo.java' ⏎ s=open(p).read() ⏎ reps=[ ⏎ ('''    /** corre`
- **Bash** `sed -n 152,163p CargaDemo.java`
- **Bash** `python3 - <<'EOF' ⏎ p='CargaDemo.java' ⏎ s=open(p).read() ⏎ s=s.replace('''    private static <T> T buscar(Map<String, T> mapa, String clave, String test) { ⏎         T valor = mapa.get(clave); ⏎     `

</details>

## 🤖 Claude

Compila. Ahora escribo los tests de integración con los datos del seed.

<details><summary>Acciones de la IA (10)</summary>

- **Write** `/home/daviddiaz/Proyectos/repo-proyectos/optify-backend/src/test/java/com/salesianostriana/dam/opify/controller/PreguntaControllerTests.java`
- **Bash** `./mvnw -B verify > /tmp/claude-1000/s/686029489432/scratchpad/verify.log 2>&1; echo exit=$?; grep -E "Tests run:|FAIL|ERROR\]" /tmp/claude-1000/s/686029489432/scratchpad/verify.log | head -40`
- **Bash** `grep -n -B2 -A25 "case p1_0.tema\|case p1_0" target/surefire-reports/*PreguntaControllerTests-output.txt 2>/dev/null | head -60; ls target/surefire-reports | head`
- **Bash** `grep -n -i -A12 "order by" /tmp/claude-1000/s/686029489432/scratchpad/verify.log | grep -i -B3 -A12 "case" | head -50`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend/src/main/java/com/salesianostriana/dam/opify && python3 - <<'EOF' ⏎ p='repository/PreguntaSpecs.java' ⏎ s=open(p).read() ⏎ a='''        retur`
- **Bash** `grep "ordenPorTemaVaPorNumero:" /tmp/claude-1000/s/686029489432/scratchpad/verify.log; grep -n -A40 "order by" /tmp/claude-1000/s/686029489432/scratchpad/verify.log | grep -A30 "case p1_0.tema" | head`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend/src/main/java/com/salesianostriana/dam/opify/repository && grep -n "tema\|Tema\|caso\|numeroDeTema" PreguntaSpecs.java`
- **Bash** `sed -n 134,180p PreguntaSpecs.java`
- **Bash** `python3 - <<'EOF' ⏎ p='PreguntaSpecs.java' ⏎ s=open(p).read() ⏎ reps=[ ⏎ ('''     * de tema no son columnas: vecesUsada es una subconsulta COUNT y el tema se ordena ⏎      * por su número con un CASE `
- **Bash** `grep -A8 "<<< ERROR\|Errors: *$" /tmp/claude-1000/s/686029489432/scratchpad/verify.log | head -20; grep -m3 -i "Exception:" target/surefire-reports/com.salesianostriana.dam.opify.controller.PreguntaCo`

</details>

## 🤖 Claude

Hibernate no acepta `length()` sobre un enum. Le paso el tema convertido a `String` con `.as(String.class)`.

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `sed -i 's|case "tema" -> List.of(cb.length(root.get("tema")), root.get("tema"));|case "tema" -> List.of(cb.length(root.get("tema").as(String.class)), root.get("tema"));|' src/main/java/com/salesianost`

</details>

## 🤖 Claude

Los 61 tests pasan. Ahora levanto la app para comprobar a mano el número de consultas por página (que no haya N+1).

<details><summary>Acciones de la IA (2)</summary>

- **Bash** `L=/tmp/claude-1000/s/686029489432/scratchpad/run.log; (./mvnw -q spring-boot:run > $L 2>&1 &) ; for i in $(seq 1 60); do grep -q "Started OpifyApplication" $L && break; sleep 2; done; grep -m1 "DataSe`
- **Bash** `kill 50849; sleep 2; ps -p 50849 >/dev/null && echo "sigue vivo" || echo "parado"`

</details>

## 🤖 Claude

Ahora actualizo `docs/API.md`.

<details><summary>Acciones de la IA (2)</summary>

- **Bash** `sed -n 88,112p docs/API.md; grep -n "PreguntaResponse\|PreguntaRequest\|### " docs/API.md | head -40`
- **Bash** `python3 - <<'EOF' ⏎ p='docs/API.md' ⏎ s=open(p).read() ⏎ reps=[ ⏎ ('''| ✅ | GET | `/preguntas` | ADMIN | – | `PageResponse<PreguntaResponse>` | A6 |''', ⏎ '''| ✅ | GET | `/preguntas?texto=&tema=&etiqu`

</details>

## 🤖 Claude

He terminado el backend de la #37. `./mvnw -B verify` pasa entero: 61 tests, 22 de ellos nuevos en [PreguntaControllerTests.java](src/test/java/com/salesianostriana/dam/opify/controller/PreguntaControllerTests.java). Está en la rama `feature/37-busqueda-avanzada-preguntas`, sin commit todavía, y no he tocado el frontend.

**Importante:** con este backend, crear o editar una pregunta desde la pantalla A8 actual da 400, porque ahora el tema es obligatorio y el front todavía no lo envía. Listar preguntas sí sigue funcionando, también en el formulario de test (A4). Así que, como dice la regla 6, esta PR no debería mergearse hasta tener el front.

**Lo que he hecho**
- **Modelo:** `Pregunta` tiene ahora tema (los 10 temas propuestos), etiquetas y fecha de última actualización, con sus índices.
- **Búsqueda (`GET /preguntas`):** todos los filtros de la issue, opcionales y combinables:
  - Cada filtro está en [PreguntaSpecs.java](src/main/java/com/salesianostriana/dam/opify/repository/PreguntaSpecs.java).
  - Se puede ordenar por fecha (por defecto), enunciado, veces usada o tema. Otro campo da 400.
  - Si `desde` es posterior a `hasta`, también da 400.
- **Sin N+1:** lo he comprobado arrancando la app. Una página son siempre 5 consultas SQL, la pidas del tamaño que la pidas.
- **`GET /temas`** para cualquier usuario autenticado.
- **Respuesta de pregunta:** añade `tema`, `etiquetas`, `tipo`, `vecesUsada` y `fechaActualizacion`. Sigue llevando `multiple` para no romper el front.
- **Datos:**
  - En `DataSeed` hay un bloque propio de la #37: etiquetas en las preguntas, 3 preguntas que no están en ningún test (una con varias respuestas correctas) y fechas variadas.
  - `carga-inicial.json` y `CargaDemo` ya cargan el tema y las etiquetas.
- **`docs/API.md`** actualizado con los filtros, `/temas` y los cambios de las peticiones y respuestas.

**Cambios respecto al plan**
- **Orden por tema:** el `CASE` no funcionó porque H2 lo ordenaba como texto ("1, 10, 2…"). En su lugar ordeno por la longitud del código y después por el código, lo que da el orden por número.
- **Fecha al crear:** salía `null` en la respuesta, así que al crear guardo con `saveAndFlush`.
- **Fecha al editar:** si solo cambias las opciones o las etiquetas, Hibernate no la actualizaba. Ahora la marco a mano.

**Pendiente**
- **No lo he probado en PostgreSQL**, solo en H2. Todo lo que uso existe también en PostgreSQL, pero conviene levantar Docker. Recuerda vaciar antes la base de datos con `docker compose down -v`.
- **Avisar a Mario:** cambian `Pregunta` y sus DTO, y he tocado su `EtiquetaService`. Ahora borrar una etiqueta que usa alguna pregunta da 409; antes habría dado 500.
- **Actualizar la issue #37:** el parámetro de texto se llama `texto`, no `q`.
- **Exportar la sesión a `ia/`**, hacer el commit y abrir la PR. Lo haré cuando me lo digas.

Revisa el código y el temario. El frontend no lo empiezo hasta que me des luz verde.

## 🧑 David

genera una bateria de consultas para comprobar que funciona

## 🤖 Claude

Haré un script que se comprueba solo: lanza cada consulta contra la app arrancada y compara el resultado con lo esperado según el `DataSeed`. Primero miro si tienes `jq`.

<details><summary>Acciones de la IA (2)</summary>

- **Bash** `which jq curl; jq --version`
- **Write** `/home/daviddiaz/Proyectos/repo-proyectos/optify-backend/scripts/probar-busqueda-preguntas.sh`

</details>

## 🤖 Claude

El script guardaba las respuestas en un fichero fijo dentro de `/tmp`. Lo cambio por `mktemp` y lo lanzo contra la app.

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `sed -i 's|/tmp/opify_resp.json|"$RESP"|g; s|^set -u$|set -u\nRESP=$(mktemp)\ntrap '"'"'rm -f "$RESP"'"'"' EXIT|' scripts/probar-busqueda-preguntas.sh && sed -i '/^rm -f "\$RESP"$/d' scripts/probar-bus`

</details>

## 🤖 Claude

Stop the app I started.

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `P=$(grep -m1 -oP 'INFO \K[0-9]+(?= ---)' /tmp/claude-1000/s/686029489432/scratchpad/run.log); echo "pid=$P"; kill "$P"; sleep 2; ps -p "$P" >/dev/null && echo "sigue vivo" || echo "parado"`

</details>

## 🤖 Claude

He creado una batería de 81 consultas en [scripts/probar-busqueda-preguntas.sh](scripts/probar-busqueda-preguntas.sh). La he lanzado contra la app arrancada y han salido las 81 bien. Después he parado la app que había levantado.

Para lanzarlo tú:
```bash
./mvnw spring-boot:run                     # en una terminal
./scripts/probar-busqueda-preguntas.sh     # en otra
```
Cada consulta sale en verde (OK) o en rojo (FALLA). Si falla, muestra la URL, el código HTTP y el valor obtenido frente al esperado. Al final da el total, y el script termina con error si alguna ha fallado.

**Qué cubre:**

| Bloque | Ejemplos |
|---|---|
| Texto | `constitucion`, `CONSTITUCIÓN` (mayúsculas y tilde), `andalucia`, texto vacío |
| Tema | `TEMA_1` da 4, `TEMA_10` da 1, `TEMA_2` da 0 |
| Etiquetas (OR) | una, dos separadas por coma, el parámetro repetido, una que no existe; la pregunta que tiene las dos no sale duplicada |
| Tipo, estado y usos | `MULTIPLE`/`UNICA`, `USADA`/`HUERFANA`, `minUsos` de 0 a 3 |
| Fechas | `desde`, `hasta` y las dos el mismo día (se incluyen ambos extremos) |
| Combinaciones | varios filtros a la vez, y el caso A6c sin resultados, que devuelve 200 con la página vacía |
| Orden | el de por defecto, por fecha, por veces usada (asc y desc), por tema (`TEMA_10` sale el último, no el segundo), y orden más filtro |
| Paginación | número de páginas, última página, `size=500` se queda en 50, el total no se duplica con filtros |
| Errores 400 | `sort` no permitido, `desde` > `hasta`, `minUsos` negativo o no numérico, enums y fechas mal escritos |
| Seguridad | sin token da 401, USER en `/preguntas` da 403, `/temas` para USER |
| CRUD | crear con tema y etiqueta, sin tema da 400, borrar una etiqueta que usa una pregunta da 409, editar, borrar |

Los resultados esperados salen de los datos del `DataSeed`, así que el script hay que lanzarlo con el backend recién arrancado. La parte de CRUD deja el banco como estaba: crea una etiqueta y una pregunta de prueba y las borra al terminar.

Funciona en Linux, porque usa `curl`, `jq` y el `date` de GNU. El script no está en git: tú decides si lo subes con la PR o lo dejas solo para ti.

## 🧑 David

haz el commit, pero no el push.

<details><summary>Acciones de la IA (2)</summary>

- **Bash** `git log --oneline -8 && git status --short && git branch --show-current`
- **Bash** `git add -A && git commit -q -F - <<'EOF' ⏎ Mejora #37: búsqueda avanzada del banco de preguntas (back) ⏎  ⏎ - Pregunta: tema (enum Tema, obligatorio), etiquetas (@ManyToMany, tabla ⏎   pregunta_etique`

</details>

## 🤖 Claude

He hecho el commit `1601144` en la rama `feature/37-busqueda-avanzada-preguntas` y no he hecho push. No queda nada sin guardar en el backend.

Incluye todo el backend de la #37: código, `docs/API.md`, tests y datos de prueba. También he metido el script `scripts/probar-busqueda-preguntas.sh`. Si prefieres que no vaya en la PR, lo saco del commit.

En el mensaje del commit he dejado anotado que en prod hay que recrear la base de datos con `docker compose down -v`, porque el tema ahora es obligatorio.

Antes de la PR quedan pendientes:
- El frontend (#36), que no empiezo hasta que me des luz verde.
- Avisar a Mario de los cambios en `Pregunta`, en sus peticiones y respuestas, y en el borrado de etiquetas.
- Exportar la sesión a `ia/` y hacer el push cuando me lo digas.

## 🧑 David

empieza con el frontend

## 🤖 Claude

Empiezo con el frontend. Primero leo la issue #36 y el código actual del banco de preguntas.

<details><summary>Acciones de la IA (5)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend && git status -sb | head -3 && git fetch -q && git log --oneline -1 origin/develop && gh issue view 36 --json title,body | jq -r '.title, .bo`
- **Bash** `find src/app -type f | sort && cat package.json | head -40`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app && cat pages/admin/banco-preguntas/banco-preguntas.ts pages/admin/banco-preguntas/banco-preguntas.html pages/admin/banco-preguntas/ba`
- **Bash** `cat pages/user/catalogo-tests/catalogo-tests.ts && sed -n 1,200p pages/user/catalogo-tests/catalogo-tests.html`
- **Bash** `cat pages/admin/formulario-pregunta/formulario-pregunta.ts pages/admin/formulario-pregunta/formulario-pregunta.html && grep -n "listar\|textoBanco\|multiple" pages/admin/formulario-test/formulario-tes`

</details>

## 🤖 Claude

Ahora reviso el diseño en Figma. Antes cargo la skill obligatoria para pasar un diseño a código.

<details><summary>Acciones de la IA (4)</summary>

- **Skill** 
- **ToolSearch** 
- **mcp__claude_ai_Figma__create_session** 
- **mcp__claude_ai_Figma__get_design_context** 

</details>

## 🤖 Claude

Tengo el diseño del panel desplegado (A6e). Miro también los estados plegado (A6b), sin resultados (A6c) y sin filtros (A6d).

<details><summary>Acciones de la IA (3)</summary>

- **mcp__claude_ai_Figma__get_screenshot** 
- **mcp__claude_ai_Figma__get_screenshot** 
- **mcp__claude_ai_Figma__get_screenshot** 

</details>

## 🤖 Claude

Ya tengo los cuatro estados del diseño. Ahora reviso los estilos globales (tokens, `.btn`, `.campo`, `.badge`) para reutilizarlos en vez de repetir valores.

<details><summary>Acciones de la IA (6)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend && ls src/ src/styles* 2>/dev/null; wc -l src/styles.scss; grep -n "^\s*--\|^\.[a-z]\|^  &--\|^  &__" src/styles.scss | head -150`
- **Bash** `cat src/styles/_tokens.scss && sed -n 40,255p src/styles.scss`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app && cat app.config.ts; grep -n "preguntas" -A3 app.routes.ts | head -30; sed -n 1,60p pages/admin/tests-admin/tests-admin.html; cat co`
- **Bash** `sed -n 60,140p pages/admin/tests-admin/tests-admin.html; cat pages/admin/tests-admin/tests-admin.scss; grep -n "debounce\|Subject\|ordenes" pages/admin/tests-admin/tests-admin.ts`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend && git checkout -q -b feature/36-busqueda-avanzada-preguntas && git branch --show-current; cd src/app; cat pages/admin/detalle-pregunta/detal`
- **Bash** `grep -n -B3 -A14 "alternarEtiqueta" pages/admin/formulario-test/formulario-test.html; grep -n -A20 "etiquetas" pages/admin/formulario-test/formulario-test.scss | head -40`

</details>

## 🤖 Claude

Empiezo por el contrato: modelos y servicios.

<details><summary>Acciones de la IA (3)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app/core && cat >> models/enums.ts <<'EOF' ⏎  ⏎ /** #37: única = 1 opción correcta; múltiple = más de 1. */ ⏎ export type TipoPregunta = `
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app/core/services && sed -n 40,60p preguntas.ts`
- **Bash** `python3 - <<'EOF' ⏎ p='preguntas.ts' ⏎ s=open(p).read() ⏎ old=s[s.index('  /** A6: una página del banco.'):s.index('  /** A7 y A8 (editar)')] ⏎ new='''  /** ⏎    * A6 (#37): búsqueda avanzada del banc`

</details>

## 🤖 Claude

Ahora una utilidad para resaltar el término buscado sin distinguir tildes ni mayúsculas, igual que hace el back, con sus tests.

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `mkdir -p /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app/shared/resaltar && cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app/shared/resaltar && cat > resaltar.ts <<'E`

</details>

## 🤖 Claude

Compruebo qué iconos exporta `@lucide/angular` antes de usarlos.

<details><summary>Acciones de la IA (2)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend && F=$(ls node_modules/@lucide/angular/*.d.ts node_modules/@lucide/angular/types/*.d.ts 2>/dev/null | head -3); echo $F; for n in Plus Search`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend && ls node_modules/@lucide/angular/; D=$(find node_modules/@lucide/angular -name "*.d.ts" | head -1); echo "$D"; for n in Plus Search X Book `

</details>

## 🤖 Claude

Todos los iconos existen. Escribo el componente del banco de preguntas.

<details><summary>Acciones de la IA (1)</summary>

- **Write** `/home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app/pages/admin/banco-preguntas/banco-preguntas.ts`

</details>

## 🤖 Claude

Ahora la plantilla, siguiendo el diseño A6b/A6e.

<details><summary>Acciones de la IA (2)</summary>

- **Write** `/home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app/pages/admin/banco-preguntas/banco-preguntas.html`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app/pages/admin/banco-preguntas && python3 - <<'EOF' ⏎ p='banco-preguntas.html' ⏎ s=open(p).read() ⏎ s=s.replace('<form class="filtros" [`

</details>

## 🤖 Claude

Ahora los estilos, usando los tokens del proyecto.

<details><summary>Acciones de la IA (4)</summary>

- **Write** `/home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app/pages/admin/banco-preguntas/banco-preguntas.scss`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend && npx ng build 2>&1 | grep -v "^\s*$" | tail -30`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app/pages/admin/formulario-pregunta && python3 - <<'EOF' ⏎ p='formulario-pregunta.ts' ⏎ s=open(p).read() ⏎ reps=[ ⏎ ("import { Component,`
- **Bash** `python3 - <<'EOF' ⏎ p='src/app/pages/admin/banco-preguntas/banco-preguntas.scss' ⏎ s=open(p).read() ⏎ i=s.index('// Figma: "Chip / Filtro activo"') ⏎ j=s.index('// ---------- Resultados y orden ------`

</details>

## 🤖 Claude

La build ya pasa. El aviso de presupuesto de 4 kB también sale en otras pantallas, como `inicio`. Ahora lanzo los tests del front.

<details><summary>Acciones de la IA (7)</summary>

- **Bash** `npm test -- --watch=false 2>&1 | tail -25`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app && cat pages/admin/panel-admin/panel-admin.spec.ts | head -60`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend && grep -rln "vi\.\|RouterTestingHarness\|fakeAsync\|useFakeTimers" src/app | head; grep -rn "vi.fn\|useFakeTimers\|RouterTestingHarness" src`
- **Write** `/home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app/pages/admin/banco-preguntas/banco-preguntas.spec.ts`
- **Bash** `npm test -- --watch=false 2>&1 | grep -vE "^\s*$" | tail -40`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app/pages/admin/banco-preguntas && python3 - <<'EOF' ⏎ p='banco-preguntas.ts' ⏎ s=open(p).read() ⏎ old=s[s.index('    // 2. Cada vez que `
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend && npm test -- --watch=false 2>&1 | grep -E "✓|×|FAIL|Test Files|Tests |Assertion|Expected|Received" | head -30`

</details>

## 🤖 Claude

Pasan los 108 tests. Ahora quiero ver la pantalla de verdad y compararla con el Figma. Miro si hay un navegador sin interfaz (headless) para hacer capturas.

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `which chromium chromium-browser google-chrome google-chrome-stable firefox 2>/dev/null; ls ~/.cache/ms-playwright 2>/dev/null; ls /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/node_modules/.`

</details>

## 🤖 Claude

Hay Google Chrome. Para hacer las capturas con sesión iniciada necesito saber dónde guarda el front el token.

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `grep -n "localStorage\|sessionStorage\|CLAVE\|KEY" src/app/core/auth/auth-service.ts | head; node --version; cat src/environments/environment.ts`

</details>

## 🤖 Claude

Guarda el token en `localStorage`. Arranco el backend y el frontend en segundo plano para hacer las capturas.

<details><summary>Acciones de la IA (3)</summary>

- **Bash** `S=/tmp/claude-1000/s/686029489432/scratchpad; cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend && (./mvnw -q spring-boot:run > $S/back.log 2>&1 &); cd /home/daviddiaz/Proyectos/repo-proyecto`
- **Bash** `S=/tmp/claude-1000/s/686029489432/scratchpad; sleep 5; grep -m1 "Started" $S/back.log; tail -3 $S/back.log | cut -c1-200`
- **Bash** `S=/tmp/claude-1000/s/686029489432/scratchpad; grep -m5 -iE "Port 8080|already in use|APPLICATION FAILED|Caused by|Description" -A3 $S/back.log | head -20; ss -ltnp 2>/dev/null | grep -E ":8080|:4200"`

</details>

## 🤖 Claude

El puerto 8080 ya lo está usando otro proceso Java (PID 56005) que no he arrancado yo. Miro qué es, sin tocarlo.

<details><summary>Acciones de la IA (13)</summary>

- **Bash** `ps -o pid,lstart,args -p 56005 | cut -c1-300; curl -s -o /dev/null -w "%{http_code}\n" localhost:8080/temas`
- **Bash** `grep -n "formControlName\|type=\"submit\"" src/app/pages/login/login.html; cat src/environments/environment.development.ts | grep apiUrl`
- **Write** `/tmp/claude-1000/s/686029489432/scratchpad/capturas.mjs`
- **Bash** `T=$(curl -s -X POST localhost:8080/auth/login -H 'Content-Type: application/json' -d '{"username":"admin","password":"admin1234"}' | jq -r .token); curl -s localhost:8080/etiquetas -H "Authorization: `
- **Bash** `S=/tmp/claude-1000/s/686029489432/scratchpad; cd $S && python3 - <<'EOF' ⏎ p='capturas.mjs' ⏎ s=open(p).read() ⏎ s=s.replace("""await captura('a6b-plegado', '/admin/preguntas?texto=constitucion&etique`
- **Read** `/tmp/claude-1000/s/686029489432/scratchpad/capturas/a6e-desplegado.png`
- **Read** `/tmp/claude-1000/s/686029489432/scratchpad/capturas/a6b-plegado.png`
- **Read** `/tmp/claude-1000/s/686029489432/scratchpad/capturas/a6c-sin-resultados.png`
- **Read** `/tmp/claude-1000/s/686029489432/scratchpad/capturas/etiquetas-abierto.png`
- **Read** `/tmp/claude-1000/s/686029489432/scratchpad/capturas/a8-formulario.png`
- **Read** `/tmp/claude-1000/s/686029489432/scratchpad/capturas/a7-detalle.png`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app/pages/admin/banco-preguntas && python3 - <<'EOF' ⏎ p='banco-preguntas.html' ⏎ s=open(p).read() ⏎ old='''                  <p class="b`
- **Read** `/tmp/claude-1000/s/686029489432/scratchpad/capturas/a6e-desplegado.png`

</details>

## 🤖 Claude

El resaltado y la cabecera ya están bien. Ahora el bloque de fechas baja a otra línea; en el diseño va en la misma fila. Lo ajusto para que quepa en esa fila y solo pase a otra si no hay sitio.

<details><summary>Acciones de la IA (3)</summary>

- **Bash** `python3 - <<'EOF' ⏎ p='banco-preguntas.scss' ⏎ s=open(p).read() ⏎ reps=[('''    &--fechas { ⏎       flex: 1 1 320px; ⏎     }''','''    // Ocupa lo que sobra de la fila; si no caben las dos fechas (260`
- **Read** `/tmp/claude-1000/s/686029489432/scratchpad/capturas/a6e-desplegado.png`
- **Bash** `S=/tmp/claude-1000/s/686029489432/scratchpad; cat > $S/interaccion.mjs <<'EOF' ⏎ const [puerto] = process.argv.slice(2); ⏎ const BASE = 'http://localhost:4200'; ⏎ const t = await (await fetch(`http://`

</details>

## 🤖 Claude

Las interacciones principales funcionan: debounce, tema, chip, detalle y orden. Fallan las de la página 2 y el tipo. Puede que sea un problema del script o un fallo real, así que lo investigo.

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `S=/tmp/claude-1000/s/686029489432/scratchpad; cat > $S/depurar.mjs <<'EOF' ⏎ const t = await (await fetch(`http://127.0.0.1:9333/json/new?about:blank`, { method: 'PUT' })).json(); ⏎ const ws = new Web`

</details>

## 🤖 Claude

El paginador funciona: el fallo era del script, que pinchaba antes de que la página terminara de cargar (2 s en vez de 2,5 s). Alargo esas esperas y repito la prueba.

<details><summary>Acciones de la IA (2)</summary>

- **Bash** `S=/tmp/claude-1000/s/686029489432/scratchpad; sed -i "s|await cdp('Page.navigate', { url: \`\${BASE}/admin/preguntas?size=6\` });\nawait esperar(2000);||" $S/interaccion.mjs; python3 - <<'EOF' ⏎ p='/t`
- **Bash** `S=/tmp/claude-1000/s/686029489432/scratchpad; python3 - <<'EOF' ⏎ p='/tmp/claude-1000/s/686029489432/scratchpad/interaccion.mjs' ⏎ s=open(p).read() ⏎ s=s.replace("await cdp('Page.navigate', { url: `${`

</details>

## 🧑 David

[Request interrupted by user for tool use]

## 🧑 David

Toma el ROL de un dev experto en Java. 
Crea um plan para realizar el frontend y una vez lo aceptes trabajas en el

## 🤖 Claude

Has parado la última prueba. Antes de seguir te preparo el plan del frontend, que tendrás que aceptar.

<details><summary>Acciones de la IA (2)</summary>

- **ToolSearch** 
- **EnterPlanMode** 

</details>

## 🤖 Claude

Reviso en qué estado ha quedado el frontend, sin cambiar nada.

<details><summary>Acciones de la IA (5)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend && git branch --show-current && git status --short; ps -o pid,args -p $(pgrep -d, -f "ng serve --port 4200|remote-debugging-port=9333|interac`
- **Bash** `git log --oneline -3 && git stash list | head -3 && grep -c "buscar\|TemaResponse" src/app/core/services/preguntas.ts src/app/core/models/pregunta.ts src/app/core/models/index.ts; grep -n "ResaltarPip`
- **AskUserQuestion** 
- **Write** `/home/daviddiaz/.claude/plans/toma-el-rol-de-lively-treehouse-of-4d123d84-4a5a-4fba-9801-352a12e1021e.md`
- **ExitPlanMode** 

</details>

## 🧑 David

This session is being continued from a previous conversation that ran out of context. The summary below covers the earlier portion of the conversation.


Summary:
## 1. Primary Request and Intent

First user message (verbatim): "Toma el rol de un profesional de Spring Boot en consultas. 
Vamos a mejorar el filtro del banco de preguntas, en la issue #37 esta toda la información que necesitas. 
Lee la issue, explicame lo que has entendido, si hay algo que no has entendido no te lo inventes y preguntamelo. 
Una vez hayas entendido todo crearas un plan, el cual yo tendré que aceptar. 
Haras el backend primero y luego el frontend, el frontend no comenzará hasta que yo de luz verde"

Subsequent: battery of test queries (done), commit without push (done), "empieza con el frontend" (green light), then — after interrupting a tool call — the LATEST request: "Toma el ROL de un dev experto en Java. 
Crea um plan para realizar el frontend y una vez lo aceptes trabajas en el" (create a plan for the frontend; once the user accepts it, work on it).

**We are currently in PLAN MODE** (entered via EnterPlanMode). Only the plan file may be edited; no other edits, no non-readonly tools. Must end turn with either AskUserQuestion or ExitPlanMode.

Plan file: `/home/daviddiaz/.claude/plans/toma-el-rol-de-lively-treehouse-of-4d123d84-4a5a-4fba-9801-352a12e1021e.md` — still contains the OLD (backend+frontend) approved plan from phase 1; system note says it must be edited/overwritten before presenting (this is a continuation of same task → rewrite it for the frontend plan, removing outdated sections).

Plan-mode rules for the plan file: begin with **Context** section; only recommended approach; concise but executable; name critical files; reference existing functions/utilities to reuse with paths; include verification section.

### User's answers to the plan-mode AskUserQuestion (most recent interaction)
1. Leftover files in frontend branch → **"Borrarlos y empezar limpio (Recomendado)"**: delete the leftover untracked files (src/app/core/models/tema.ts, src/app/core/services/temas.ts, temas.spec.ts, src/app/shared/resaltar/, src/app/pages/admin/banco-preguntas/banco-preguntas.spec.ts); plan starts from develop as is; each file is recreated in its step so the user can review it whole. (Deletion happens after plan approval, as a plan step.)
2. Scope → **"A6 + tema/etiquetas en A8 y A7 (Recomendado)"**: A6 question bank with advanced search, tema selector + tags in A8 form, tema/tags/usage in A7 detail.

## 2. Key Technical Concepts
- Backend: Spring Boot 4.2, Java 21, Spring Data JPA 4.2 Specifications, H2 dev / PostgreSQL prod.
- Frontend: Angular 22, Reactive Forms, signals, standalone components, `withComponentInputBinding`, @lucide/angular icons, Vitest (`npm test -- --watch=false`), `npm run build` (component style budget: warning 4 kB, **error 8 kB**), `ng serve` port 4200, dev apiUrl `http://localhost:8080`, prod `/api`.
- Design tokens in `src/styles/_tokens.scss`; global classes in `src/styles.scss` (.btn/--primario/--secundario/--fantasma/--peligro, .btn-icono/--peligro, .badge/--verde/--azul/--turquesa/--gris/--naranja/--rojo, .campo, .texto-secundario).
- Team rules (AGENTS.md, both repos): respond in Spanish; rule 6: if a DTO changes, back + front interface + docs/API.md in same PR and notify group; branches from develop, PR to develop with `Closes #n`, CI `build`, export AI session to `ia/davidiazstoica05-ux/`. Team: davidiazstoica05-ux = David; perezacmar25-cpu = Mario (HU-10 bank, HU-12 tags); A6 replaces HU-10 screen → notify Mario. Delivery v1.0: 23/12/2026 11:00. Today 2026-12-21.
- AGENTS.md also says not to write code unless explicitly asked (the user has explicitly asked).
- Auth token stored in localStorage (`opify.token`, `opify.usuario`). Dev users from seed: admin/admin1234, user/user1234.

## 3. Files and Code Sections

### Repos
- `/home/daviddiaz/Proyectos/repo-proyectos/optify-backend` (GitHub davidiazstoica05-ux/opify-backend)
- `/home/daviddiaz/Proyectos/repo-proyectos/opify-frontend` (GitHub davidiazstoica05-ux/opify-frontend)
- Root is not a git repo.

### Backend (DONE, committed, not pushed)
Branch `feature/37-busqueda-avanzada-preguntas`, commit `1601144` "Mejora #37: búsqueda avanzada del banco de preguntas (back)"; working tree clean after commit. Includes: Tema enum (TEMA_1..TEMA_10, numero+nombre), TipoPregunta, EstadoPregunta, Pregunta (tema, fechaActualizacion @UpdateTimestamp, @ManyToMany etiquetas, indexes), TestPregunta index, TemaResponse, PreguntaResponse/Request/Filtro, PreguntaSpecs, repositories, PreguntaService, PreguntaController, TemaController, EtiquetaService (409 if tag used by a question — Mario's file), DataSeed (#37 block, 11 questions), carga-inicial.json + CargaDemo with tema/etiquetas, docs/API.md, PreguntaControllerTests, `scripts/probar-busqueda-preguntas.sh` (81-query battery).

API contract for front:
- `GET /preguntas?texto=&tema=&etiquetas=1,4&tipo=UNICA|MULTIPLE&estado=USADA|HUERFANA&minUsos=&desde=&hasta=&page=&size=&sort=fechaActualizacion|enunciado|vecesUsada|tema,asc|desc` (default fechaActualizacion desc; max size 50; etiquetas OR; 400 on invalid sort/dates/enums).
- `GET /temas` (authenticated) → `[{codigo, numero, nombre}]`.
- `PreguntaResponse`: {id, enunciado, explicacion, tema:{codigo,numero,nombre}, etiquetas:[{id,nombre,color}], tipo, multiple, vecesUsada, fechaActualizacion, opciones:[{id,orden,texto,correcta}]}.
- `PreguntaRequest`: enunciado, explicacion, tema (required, code), etiquetaIds (optional), opciones (≥2, ≥1 correct).
- Seed tag ids observed in a running dev back: 1 Fácil, 2 Medio, 3 Difícil, 4 Simulacro, 5 Constitución, 6 Estatuto de Andalucía.

### Frontend current state
Branch `feature/36-busqueda-avanzada-preguntas` (created by me from develop, HEAD fee59f6). `git status --short` shows ONLY untracked leftovers:
```
?? src/app/core/models/tema.ts
?? src/app/core/services/temas.spec.ts
?? src/app/core/services/temas.ts
?? src/app/pages/admin/banco-preguntas/banco-preguntas.spec.ts
?? src/app/shared/resaltar/
```
All modifications to tracked files have been reverted (outside my actions — the rejection/interrupt; do not try to restore them; user chose to start clean). My edit to preguntas.spec.ts was also reverted.

Frontend files relevant to the plan (original state):
- `src/app/core/services/preguntas.ts`: `Preguntas` with `listar(page, texto)` (sends ?texto=), obtener, crear, editar, borrar. `listar` is also used by `pages/admin/formulario-test/formulario-test.ts` (A4 selector, `cargarBanco`) → keep it.
- `src/app/core/services/preguntas.spec.ts`: only "should be created".
- `src/app/core/services/etiquetas.ts`: `Etiquetas.listar()`; etiquetas.spec.ts uses HttpTestingController (style to copy).
- `src/app/core/models/`: enums.ts, common.ts (PageResponse, PageParams {page,size,sort}), etiqueta.ts, pregunta.ts (OpcionResponse, PreguntaResponse {id,enunciado,explicacion,multiple,opciones}, OpcionRequest, PreguntaRequest), index.ts barrel.
- `pages/admin/banco-preguntas/{ts,html,scss}`: simple list with search box, table Enunciado/Opciones/Acciones, `Paginador`, `ConfirmarBorrado.abrir({titulo,mensaje})`, `Avisos.mostrar(msg,'error'|'exito')`, `mensajeDeError(err)` from core/errores/problem-details. Route `/admin/preguntas`, children `nueva`, `:id`, `:id/editar` (app.routes.ts).
- `pages/admin/formulario-pregunta/*` (A8): form {enunciado, explicacion, opciones FormArray}; `id = input<string>()`; uses `ErrorCampo`.
- `pages/admin/detalle-pregunta/*` (A7).
- `pages/admin/formulario-test/*`: tag checkbox pattern (`tieneEtiqueta`, `alternarEtiqueta`).
- `pages/admin/tests-admin/*`: filter bar + table card styling pattern (A2).
- `shared/paginador/paginador.ts`: `<app-paginador [pagina]="p" etiqueta="preguntas" (cambioPagina)="..."/>`, page base 0.

### Figma (file key XH6v15L7CYZ5gbmsnN9ycG; session c2030a1c-ab7d-41a1-a03e-5af0599f9c8c; skill figma:figma-design-to-code loaded — pass skillNames "figma-design-to-code" to get_design_context)
A6e node 115:3754 (got design context), A6b 110:3314, A6c 111:3501, A6d 111:3834 (screenshots). Design: header "Banco de preguntas" + "Búsqueda avanzada · N preguntas en el banco" + "Nueva pregunta"; white filter card: row search ("Buscar en el enunciado…", X), tema select (book icon, "Todos los temas"), compact tag multiselect ("Todas las etiquetas"/"Procedimiento +1"), "Más filtros/Menos filtros" button with counter of active advanced filters; gray panel: TIPO segmented (Todas/Única/Múltiple), ESTADO segmented (Todas/Usadas en algún test/Huérfanas), USADA MÍNIMO stepper "− 2 + veces", ACTUALIZADA ENTRE Desde/Hasta (same row); "Filtros activos:" chips with X + "Limpiar filtros" (or "Sin filtros activos: se muestran todas las preguntas"); results bar "N preguntas encontradas", "Ordenar por" select, Ascendente/Descendente button, "Por página" (design shows 6); table columns "TEMA · ENUNCIADO · ETIQUETAS" (sortable), TIPO, VECES USADA (with bar), ACTUALIZADA (dd/MM/yyyy), ACCIONES (ver/editar/borrar icons); TEMA n badge + tema name above statement; search term highlighted bold green; empty state A6c "Ninguna pregunta coincide con estos filtros" + "Prueba a quitar algún filtro, buscar otra palabra o cambiar el estado. Ojo: una pregunta huérfana nunca puede tener usos." + "Limpiar filtros".

Frontend issue #36 checklist: barra siempre visible (buscar, tema, etiquetas); "Más filtros" with counter; all filters in one FormGroup, panel open state is view-only; debounce and back to page 0 on filter change; chips incl. closed panel + "Limpiar filtros"; filters, sort and page in URL query params (survive reload/back); "N preguntas encontradas", Ordenar por (fecha, enunciado, veces usada, tema), direction, page size; table as above; sortable headers with icon, active marked; reuse HU-01 paginator; empty state; interfaces in core/models with tema, etiquetas, vecesUsada; service builds HttpParams only with filled filters. Replaces Mario's A6 screen — notify him.

## 4. Errors and fixes (lessons for re-implementation)
Backend (already fixed & committed): CASE order by sorted as text in H2 → order tema by `cb.length(root.get("tema").as(String.class))` then tema; fechaActualizacion null on create → saveAndFlush.

Frontend (first attempt, now reverted — apply these when re-implementing):
- Build fails in formulario-pregunta if PreguntaRequest requires `tema` and A8 form doesn't include it.
- Component scss exceeded 8 kB error budget → moved `.chip`, `.segmentado`, `.stepper` styles to global `src/styles.scss` (got component to 7.38 kB, warning only).
- Per-control valueChanges with `merge` navigated with invalid date range (validity not yet computed) → use `this.form.valueChanges.pipe(debounce(() => form.controls.texto.value.trim() !== estado().filtro.texto ? timer(300) : of(true)))` and check `form.valid`.
- Highlight with `@if` text interpolation inside `<mark>` added extra spaces between letters → render one `<span [class.banco__marca]="trozo.marcado">{{ trozo.texto }}</span>` per chunk.
- "VECES USADA" header wrapped → col width 140px + `white-space: nowrap` on header button.
- Date range block wrapped to second row or truncated → `&--fechas { flex: 1 1 0; min-width: 260px; }` and inputs `min-width: 0; padding: 0 10px`.
- Template details: `(submit)` preventDefault unnecessary with [formGroup]; NgTemplateOutlet must be imported for `*ngTemplateOutlet`.

Design used in first attempt (worked: build passed, 108/108 tests in 24 files passed before the last CSS tweaks): 
- Service `buscar(filtro: PreguntaFiltro, pagina: PageParams = {})` building HttpParams only for non-empty values (texto trimmed, etiquetas joined by ',', minUsos 0 omitted); `listar(page, texto)` = `buscar({texto}, {page})`.
- Models: TipoPregunta, EstadoPregunta in enums.ts; tema.ts TemaResponse {codigo, numero, nombre}; PreguntaResponse + tema, etiquetas, tipo, vecesUsada, fechaActualizacion; PreguntaRequest + tema: string, etiquetaIds?: number[]; PreguntaFiltro; OrdenPregunta.
- Services `Temas.listar()`.
- shared/resaltar: `resaltar(texto, termino): {texto, marcado}[]` accent/case-insensitive via per-letter `normalize('NFD')[0].toLowerCase()`; pipe `ResaltarPipe` name 'resaltar'.
- BancoPreguntas: URL query params are source of truth (queryParamMap subscription → parse state → setValue with emitEvent:false unless own navigation (tracked key) → one request, cancel previous subscription); navigate with replaceUrl: true; only non-default params in URL (sort default fechaActualizacion,desc; size default 10; sizes [6,10,20,50]); signals pagina, temas, etiquetas, totalBanco (buscar({}, {size:1})), masFiltrosAbierto (auto-open if advanced filters in URL), etiquetasAbierto (close on outside click/Escape via host listeners); computed chips, numAvanzados, maxUsos; group validator desde ≤ hasta.
- A8: tema select (required, "Elige el tema") + tag checkboxes; on edit set tema.codigo and etiquetas ids. A7: tema badge + name, tags, "Respuesta única/múltiple · Usada en N test(s)".
- Component spec used RouterTestingHarness with fake services, `vi.useFakeTimers()` for the 300 ms debounce (8 tests).

## 5. Problem Solving / checks run

Backend checks:
- `./mvnw -q -B compile`: passed. `./mvnw -B verify`: first run 2 failures (fecha null on create; tema order), then 1 failure, then 1 error (length() on enum), final **BUILD SUCCESS, 61/61 tests** (22 in PreguntaControllerTests).
- Manual run: DataSeed 11 questions; a page = 5 SQL queries (no N+1); invalid sort → 400 Problem Details; /temas OK.
- Battery script against running app: **81 correct, 0 failed**; app stopped afterwards (verified "parado").
- NOT tested on PostgreSQL.

Frontend checks (first attempt, on code since reverted):
- `npx ng build`: failed (A8 missing tema), then failed (8 kB budget), then passed with budget warnings (also pre-existing warnings in inicio, resultado, realizar-test scss).
- `npm test -- --watch=false`: baseline after service/model changes 100/100; with component spec 1 failed/107 passed (date range) → fixed → **108/108 passed**. After later CSS/highlight tweaks tests were not rerun.
- Headless Chrome screenshots of A6d, A6b, A6e, A6c, tag dropdown, A8, A7: matched design after fixes.
- Real-browser interaction script: first run 5 FAIL (page 2/tipo/back — script clicked before load); second run 2 FAIL (first debounce check, script timing — page not yet loaded at 2.5 s), rest OK (page 2, reset to page 0, back keeps filters, chips, sort header); third run (two passes with 3.5 s initial wait) was **interrupted/rejected by the user** — result unknown.

Processes I started that are STILL RUNNING (checked in plan mode; should be stopped as part of the plan / when allowed — I started them): `ng serve --port 4200` (PIDs 62311 npm exec, 62488 ng serve) and headless Chrome with `--remote-debugging-port=9333 --user-data-dir=/tmp/claude-1000/s/686029489432/scratchpad/chrome` (parent PID 64146). My backend mvn run failed to start because port 8080 was already in use.
**PID 56005**: a Java backend process from optify-backend/target/classes on port 8080, started 18:40:57, NOT started by me — do not stop it unless the user asks.
Scratchpad `/tmp/claude-1000/s/686029489432/scratchpad` contains capturas.mjs, interaccion.mjs, depurar.mjs, capturas/, logs.

Things I changed that I did not create (all committed in backend and user-requested): existing backend files incl. Mario's EtiquetaService. In frontend all tracked-file changes are reverted.

## 6. All user messages
1. "Toma el rol de un profesional de Spring Boot en consultas. \nVamos a mejorar el filtro del banco de preguntas, en la issue #37 esta toda la información que necesitas. \nLee la issue, explicame lo que has entendido, si hay algo que no has entendido no te lo inventes y preguntamelo. \nUna vez hayas entendido todo crearas un plan, el cual yo tendré que aceptar. \nHaras el backend primero y luego el frontend, el frontend no comenzará hasta que yo de luz verde"
   (AskUserQuestion answers: Etiquetas "@ManyToMany + OR"; Temario "Generala tu como sea conveniente, muestramela y yo veo si debería de aceptar"; Prod "Prod se puede vaciar"; Búsqueda "no se puede reutilizar texto? " → kept `texto` param. Then approved the plan incl. temario.)
2. "genera una bateria de consultas para comprobar que funciona"
3. "haz el commit, pero no el push."
4. "empieza con el frontend"
5. [Request interrupted by user for tool use] then "Toma el ROL de un dev experto en Java. \nCrea um plan para realizar el frontend y una vez lo aceptes trabajas en el"
   (AskUserQuestion answers: "Borrarlos y empezar limpio (Recomendado)"; "A6 + tema/etiquetas en A8 y A7 (Recomendado)".)

Constraints in effect: **Do not push** ("haz el commit, pero no el push."). Frontend green light given, but now plan must be approved before working. Treat user email (davidiazstoica05@gmail.com) as private; never send to external services without asking.

Attribution for git commits (from system reminder): end commit messages with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; PR descriptions end with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.

## 7. Pending Tasks
- NOW: write the frontend plan into the plan file and call ExitPlanMode; after approval, implement it.
- Later (not yet requested to execute): notify Mario (HU-10/HU-12: Pregunta, DTOs, EtiquetaService, A6 screen replacement); update issue #37 (param is `texto`, not `q`); export session to `ia/davidiazstoica05-ux/`; push/PR only when user says; test on PostgreSQL (`docker compose down -v` first). Backend PR should not be merged without the front (A8 would 400).

## 8. Current Work
In plan mode. Just received the user's two answers (delete leftovers; scope A6 + A8 + A7). Next action is to rewrite the plan file with a frontend-only plan in Spanish and call ExitPlanMode. (ExitPlanMode is a deferred tool whose schema was previously loaded via ToolSearch "select:ExitPlanMode"; reload if needed.)

## 9. Optional Next Step
Overwrite `/home/daviddiaz/.claude/plans/toma-el-rol-de-lively-treehouse-of-4d123d84-4a5a-4fba-9801-352a12e1021e.md` with the frontend plan: Context; decisions (delete leftovers, scope A6+A8+A7, no push); step 0 delete the untracked leftovers and stop my leftover ng serve/Chrome processes (not PID 56005); steps: models → services (buscar + listar kept, temas) with specs → resaltar pipe → BancoPreguntas (URL state, FormGroup, debounce, chips, table, empty state; chip/segmented/stepper styles global due to 8 kB budget) → A8 → A7 → component spec; verification: `npm test -- --watch=false`, `npm run build`, run back+front and compare with Figma, check A4 selector still works; then show diff for review. Then call ExitPlanMode. User's words: "Crea um plan para realizar el frontend y una vez lo aceptes trabajas en el".

If you need specific details from before compaction (like exact code snippets, error messages, or content you generated), read the full transcript at: /home/daviddiaz/.claude/projects/-home-daviddiaz-Proyectos-repo-proyectos/4d123d84-4a5a-4fba-9801-352a12e1021e.jsonl
Continue the conversation from where it left off without asking the user any further questions. Resume directly — do not acknowledge the summary, do not recap what was happening, do not preface with "I'll continue" or similar. Pick up the last task as if the break never happened.

The messages after this summary are the most recent messages from before compaction, kept verbatim. The summary was written without seeing them, so something it says has not happened yet may already have happened in them.

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `git status --short && git branch --show-current && ps -o pid,cmd -p 62311,62488,64146,56005; rm -r src/app/core/models/tema.ts src/app/core/services/temas.ts src/app/core/services/temas.spec.ts src/ap`

</details>

## 🤖 Claude

Los restos ya están borrados. Ahora paro mis procesos; tu backend (PID 56005) ya no aparece en la lista. Después leo los archivos que voy a tocar.

<details><summary>Acciones de la IA (3)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend; kill 62488 62311 64146; sleep 2; ps -o pid,cmd -p 62311,62488,64146; ss -ltnp 2>/dev/null | grep -E ':(8080|4200|9333)\b' ⏎ cd src/app; cat `
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src; cat app/pages/admin/banco-preguntas/banco-preguntas.{ts,html,scss} app/shared/paginador/paginador.{ts,html}; cat styles.scss styles/_tok`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app/pages/admin; cat formulario-pregunta/*.{ts,html,scss} detalle-pregunta/*.{ts,html,scss}; cat tests-admin/*.scss; grep -n -B2 -A8 "tie`

</details>

## 🤖 Claude

La sesión se cortó mientras paraba los procesos y leía los archivos. Antes de seguir compruebo qué llegó a hacerse.

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend && git status --short && git branch --show-current; ps -eo pid,lstart,cmd | grep -E 'ng serve|remote-debugging-port=9333|optify-backend' | gr`

</details>

## 🤖 Claude

Mis procesos ya están parados, no hay nada escuchando en 8080, 4200 ni 9333, y la rama está limpia. Sigo leyendo y luego hago el paso 1.

<details><summary>Acciones de la IA (2)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src; cat app/pages/admin/banco-preguntas/banco-preguntas.{ts,html,scss} app/shared/paginador/paginador.{ts,html} styles.scss styles/_tokens.s`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app/pages/admin; cat formulario-pregunta/*.{ts,html,scss} detalle-pregunta/*.{ts,html,scss}; cat tests-admin/*.scss; grep -n -A8 "tieneEt`

</details>

## 🤖 Claude

Paso 1 (contrato) y paso 2 (resaltado).

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app ⏎ cat >> core/models/enums.ts <<'EOF' ⏎  ⏎ /** UNICA: una sola respuesta correcta; MULTIPLE: varias. */ ⏎ export type TipoPregunta = `

</details>

## 🤖 Claude

Antes de escribir la pantalla A6 vuelvo a mirar el Figma, porque es la referencia visual.

<details><summary>Acciones de la IA (2)</summary>

- **ToolSearch** 
- **mcp__claude_ai_Figma__get_design_context** 

</details>

## 🤖 Claude

El diseño coincide con lo previsto en el plan. Los iconos ya están en `@lucide/angular`, así que no descargo assets. Escribo la pantalla A6.

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app/pages/admin/banco-preguntas ⏎ cat > banco-preguntas.ts <<'EOF' ⏎ import { DatePipe } from '@angular/common'; ⏎ import { Component, El`

</details>

## 🤖 Claude

`mensajeDeError` acepta `unknown`, así que quito el casteo que sobra. Después hago el paso 4 (A8 y A7).

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend ⏎ sed -i 's/mensajeDeError(err as Parameters<typeof mensajeDeError>\[0\])/mensajeDeError(err)/' src/app/pages/admin/banco-preguntas/banco-pre`

</details>

## 🤖 Claude

Los tests pasan. Al formatear toda la carpeta `core`, Prettier cambió también cinco archivos que no son de esta tarea (estaban limpios antes), así que los restauro. Después compilo.

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend ⏎ git checkout -- src/app/core/services/{estadisticas.spec,historial-realizaciones.spec,historial-realizaciones,realizaciones,usuarios}.ts ⏎ `

</details>

## 🤖 Claude

Build y tests en verde; solo queda el aviso de tamaño del SCSS, sin error. Ahora lo pruebo de verdad: arranco el back de la #37 y el front, y los pararé al terminar.

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `S=/tmp/claude-1000/s/686029489432/scratchpad; ls $S; cat $S/capturas.mjs $S/interaccion.mjs; git -C /home/daviddiaz/Proyectos/repo-proyectos/optify-backend status -sb | head; ss -ltn | grep -E ':(8080`

</details>

## 🤖 Claude

Arranco el back, `ng serve` y un Chrome headless en segundo plano, y adapto mis scripts a los nuevos selectores.

<details><summary>Acciones de la IA (4)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend && exec ./mvnw -q spring-boot:run > /tmp/claude-1000/s/686029489432/scratchpad/back.log 2>&1`
- **Bash** `exec npx ng serve --port 4200 > /tmp/claude-1000/s/686029489432/scratchpad/front.log 2>&1`
- **Bash** `exec google-chrome --headless=new --remote-debugging-port=9333 --user-data-dir=/tmp/claude-1000/s/686029489432/scratchpad/chrome --no-first-run --disable-gpu about:blank > /tmp/claude-1000/s/686029489`
- **Bash** `S=/tmp/claude-1000/s/686029489432/scratchpad; cd $S ⏎ sed -i "s/\.filtros__mas/.banco__boton--mas/; s/\.filtros__desplegable/.banco__etiquetas > button/" capturas.mjs ⏎ sed -i "s/\.resultados__total s`

</details>

## 🤖 Claude

Las 13 comprobaciones en el navegador pasan. Reviso las capturas contra el Figma.

<details><summary>Acciones de la IA (7)</summary>

- **Read** `/tmp/claude-1000/s/686029489432/scratchpad/capturas/a6e-desplegado.png`
- **Read** `/tmp/claude-1000/s/686029489432/scratchpad/capturas/a6b-plegado.png`
- **Read** `/tmp/claude-1000/s/686029489432/scratchpad/capturas/a6c-sin-resultados.png`
- **Read** `/tmp/claude-1000/s/686029489432/scratchpad/capturas/etiquetas-abierto.png`
- **Read** `/tmp/claude-1000/s/686029489432/scratchpad/capturas/a8-formulario.png`
- **Read** `/tmp/claude-1000/s/686029489432/scratchpad/capturas/a7-detalle.png`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend ⏎ sed -i 's/anadir(`Mín. ${f.minUsos} usos`/anadir(`Mín. ${f.minUsos} ${f.minUsos === 1 ? '"'"'uso'"'"' : '"'"'usos'"'"'}`/' src/app/pages/ad`

</details>

## 🤖 Claude

Todo pasa. Paro los tres procesos que arranqué y hago la pasada final de tests y build.

<details><summary>Acciones de la IA (5)</summary>

- **ToolSearch** 
- **TaskStop** 
- **TaskStop** 
- **TaskStop** 
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend; sleep 3; ss -ltn | grep -E ':(8080|4200|9333)\b' || echo "puertos libres"; npm test -- --watch=false 2>&1 | grep -E 'Tests |Test Files'; npm`

</details>

## 🤖 Claude

El frontend de la #36 ya está hecho en `feature/36-busqueda-avanzada-preguntas`, **sin commit**, para que lo revises.

**Qué hay**
- **Banco de preguntas (A6):** búsqueda avanzada como en el Figma, con filtros, chips, orden, paginación y estado sin resultados. Todo se guarda en la URL. La lógica está en [banco-preguntas.ts](opify-frontend/src/app/pages/admin/banco-preguntas/banco-preguntas.ts).
- **Formulario (A8):** tema obligatorio y etiquetas, así que crear y editar vuelven a funcionar con tu back.
- **Detalle (A7):** tema, etiquetas, tipo y número de tests en los que se usa.
- **Contrato:** modelos, servicio de preguntas, servicio nuevo de temas y el resaltado del término buscado. Los chips, el control segmentado y el contador de usos están en `styles.scss`.

**Comprobado**
- Los 104 tests pasan y el build compila. Queda un aviso de tamaño en el SCSS del banco (5,22 kB sobre 4; el error salta a 8).
- Contra tu back real he probado el debounce, los chips, la paginación, volver atrás, el orden, crear, editar, borrar y el buscador del formulario de test (A4).
- He comparado las capturas con el Figma. El filtro de fechas solo está probado con tests, no a mano en el navegador.
- He parado el back, `ng serve` y Chrome, que había arrancado yo.

**Diferencias con el Figma o la issue**
- **«← Volver al banco»:** el enlace del detalle pierde los filtros; el botón atrás del navegador los conserva. Se puede arreglar en A7 si quieres.
- **Fechas:** uso el campo de fecha del navegador, que muestra `dd/mm/aaaa` en lugar de «Desde» y «Hasta».
- **Desplegables:** «Ordenar por» y «Por página» tienen el aspecto nativo.
- **Por página:** por defecto son 10; el Figma enseña 6.

**Pendiente**
- **Commit:** dímelo cuando lo hayas revisado. El push y las PR van aparte, y la del back no debe mergearse sin la del front.
- **Avisar a Mario:** esta pantalla sustituye a la suya y he cambiado los DTO de preguntas.
- **Antes de la entrega:** falta probar el back en PostgreSQL, corregir la issue #37 (el parámetro es `texto`, no `q`) y exportar esta conversación a `ia/`.

## 🧑 David

haz el commit, y push

<details><summary>Acciones de la IA (2)</summary>

- **Bash** `git fetch -q origin; git status -sb; git remote -v; git log --oneline -5 origin/develop; echo "behind: $(git rev-list --count HEAD..origin/develop)"; git config user.name; git diff --stat | tail -1`
- **Bash** `git add src && git commit -q -F - <<'EOF' ⏎ Mejora #36: búsqueda avanzada del banco de preguntas (front) ⏎  ⏎ - A6: filtros por texto, tema, etiquetas, tipo, estado, usos y fechas, con ⏎   chips, orde`

</details>

## 🤖 Claude

He hecho el commit del frontend (`eca8893`, «Mejora #36: búsqueda avanzada del banco de preguntas (front)») y lo he subido a `origin/feature/36-busqueda-avanzada-preguntas`. No he abierto ninguna PR.

El backend no lo he subido: su commit (`1601144`) sigue solo en tu máquina, porque antes me pediste no hacer push de él. Sin ese commit en GitHub, nadie puede probar el front que acabo de subir.

¿Subo también la rama `feature/37-busqueda-avanzada-preguntas` del repo `optify-backend`?
