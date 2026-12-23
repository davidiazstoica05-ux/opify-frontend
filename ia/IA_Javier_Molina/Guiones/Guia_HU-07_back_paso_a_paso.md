# Guía paso a paso · HU-07 (back) · Historial de realizaciones

Guía para implementar **tú mismo, copiando y pegando poco a poco**, la parte de back de la HU-07 en `opify-backend`. Cada paso termina con una **prueba** y un **commit**, así si algo falla sabes exactamente qué paso lo rompió.

**Qué vas a construir** (solo estos 3 endpoints, nada de otras HU):

| Endpoint | Rol | Qué hace |
|---|---|---|
| `GET /realizaciones/mias` | USER | Mis realizaciones, paginadas, más recientes primero |
| `DELETE /realizaciones/{id}` | dueño o ADMIN | Borra una realización (404 si no existe, 403 si es ajena) |
| `GET /admin/realizaciones` | ADMIN | Todas las realizaciones, con filtros opcionales `usuarioId` y `testId` |

**Ficheros que vas a tocar:**

```
src/main/java/com/salesianostriana/dam/opify/
├── config/DataSeed.java                          (EDITAR: tu bloque de datos de prueba)
├── repository/RealizacionRepository.java         (EDITAR: 2 métodos nuevos)
├── service/RealizacionHistorialService.java      (NUEVO)
└── controller/RealizacionHistorialController.java (NUEVO)
docs/API.md                                       (EDITAR: marcar ✅ y detalles)
```

No toques `SecurityConfig`, `GlobalExceptionHandler`, `UsuarioActual` ni nada de las HU de tus compañeros.

---

## Parte 0 · Antes de empezar

1. **Java 21** instalado. Comprueba: `java -version` (debe decir 21).
2. **Git** y acceso al repo `davidiazstoica05-ux/opify-backend`.
3. Un editor (IntelliJ IDEA recomendado: `Alt+Enter` te añade los `import` que falten).
4. Una terminal **dentro de la carpeta `opify-backend`**.

> **Windows:** donde ponga `./mvnw` usa `.\mvnw.cmd` (PowerShell) o `mvnw.cmd` (cmd). Donde ponga `curl`, en PowerShell escribe `curl.exe` (a secas es un alias de otro comando). Si prefieres, los `GET` también se pueden probar pegando la URL en el navegador, y los `DELETE` con Postman o el cliente HTTP de IntelliJ.

---

## Parte 1 · Git: crear tu rama

Reglas del equipo: `main` y `develop` están **protegidas** (no se hace push directo). Se trabaja en `feature/HU-XX-descripcion` y se entra en `develop` con una Pull Request.

### 1.1 Si aún no tienes el repo

```bash
git clone https://github.com/davidiazstoica05-ux/opify-backend.git
cd opify-backend
```

### 1.2 Actualizar y crear la rama

```bash
git fetch origin                                   # baja la información del remoto (no cambia tus archivos)
git switch develop                                 # te pasas a develop
git pull origin develop                            # actualizas develop con lo último (HU-01 ya viene dentro)
git switch -c feature/HU-07-historial-realizaciones   # creas la rama y te cambias a ella
```

| Comando | Para qué sirve |
|---|---|
| `git fetch origin` | Descarga el estado del remoto sin tocar tu código |
| `git switch develop` | Cambia de rama |
| `git pull origin develop` | Trae a tu `develop` local lo que hay en el remoto |
| `git switch -c <nombre>` | `-c` = crear la rama nueva y cambiarte a ella |

### 1.3 Comprobar dónde estás

```bash
git branch --show-current      # debe decir: feature/HU-07-historial-realizaciones
git status                     # debe decir: nothing to commit, working tree clean
ls src/main/java/com/salesianostriana/dam/opify/service   # debe existir UsuarioActual.java
```

Si `UsuarioActual.java` **no** existe, tu `develop` está desactualizado: repite `git pull origin develop`.

---

## Parte 2 · Implementación paso a paso

### Paso 1 · Datos de prueba (DataSeed)

**Para qué:** para probar bien el historial necesitas más de 1 realización y de más de un usuario. El seed solo trae 1 (de `user`). Añadimos 4 en un **bloque propio** (así no se mezcla con el de tus compañeros).

**Fichero:** `src/main/java/com/salesianostriana/dam/opify/config/DataSeed.java`

**1a.** Busca estas líneas (los favoritos y el `log.info`):

```java
        // ---------- Favoritos ----------
        favoritoRepository.save(Favorito.builder().usuario(user).test(t2).build());
        favoritoRepository.save(Favorito.builder().usuario(lucia).test(t1).build());

        log.info("DataSeed: {} usuarios, ...
```

**Pega este bloque justo después de los dos `favoritoRepository.save(...)` y antes del `log.info`:**

```java
        // ---------- HU-07 (Javi): más realizaciones para probar el historial ----------
        // Sin respuestas guardadas: sirven para los listados (U6, A12), no para la corrección (U5).
        // Con ellas "user" tiene 3 (una en curso) y "lucia" 2, y hay varios tests y fechas distintas.
        realizacionSinRespuestas(user, t2, EstadoRealizacion.FINALIZADA, 3, 7.5, 3, 1, 0);
        realizacionSinRespuestas(user, t1, EstadoRealizacion.EN_CURSO, 0, 0, 0, 0, 0);
        realizacionSinRespuestas(lucia, t1, EstadoRealizacion.FINALIZADA, 2, 10, 4, 0, 0);
        realizacionSinRespuestas(lucia, t2, EstadoRealizacion.FINALIZADA, 5, 5, 2, 1, 1);

```

**1b.** Baja hasta el **final del fichero**. Antes de la última llave `}` de la clase, pega este método (déjalo después del método `respuestaUsuario(...)`):

```java

    /**
     * HU-07 (Javi): realización de ejemplo sin respuestas. Máximo fijo de 4 puntos; los puntos
     * obtenidos salen de la nota. Una realización EN_CURSO empieza hace unos minutos y no tiene fin.
     */
    private void realizacionSinRespuestas(Usuario usuario, Test test, EstadoRealizacion estado, int diasAtras,
                                          double nota, int aciertos, int fallos, int enBlanco) {
        boolean finalizada = estado == EstadoRealizacion.FINALIZADA;
        LocalDateTime inicio = finalizada
                ? LocalDateTime.now().minusDays(diasAtras)
                : LocalDateTime.now().minusMinutes(10);
        realizacionRepository.save(Realizacion.builder()
                .usuario(usuario)
                .test(test)
                .fechaInicio(inicio)
                .fechaFin(finalizada ? inicio.plusMinutes(8) : null)
                .estado(estado)
                .puntuacionObtenida(nota * 4 / 10)
                .puntuacionMaxima(4)
                .nota(nota)
                .aciertos(aciertos).fallos(fallos).enBlanco(enBlanco)
                .build());
    }
```

No hacen falta imports nuevos (el fichero ya importa `model.*` y `LocalDateTime`).

**Probar:**

```bash
./mvnw spring-boot:run
```

Espera a ver `Started OpifyApplication`. Debes ver en el log una línea así (fíjate en **5 realizaciones**):

```
DataSeed: 3 usuarios, ... 5 realizaciones, 2 favoritos
```

Opcional, mira los datos en la consola H2: abre <http://localhost:8080/h2-console>, JDBC URL `jdbc:h2:mem:opify`, usuario `sa`, contraseña vacía, y ejecuta:

```sql
SELECT r.id, u.username, r.estado, r.fecha_inicio
FROM realizacion r JOIN usuario u ON u.id = r.usuario_id
ORDER BY r.fecha_inicio DESC;
```

Debes ver 5 filas (3 de `user`, 2 de `lucia`). Para el resto de la guía conviene que anotes los ids. Para parar la app: `Ctrl + C`.

**Commit:**

```bash
git add src/main/java/com/salesianostriana/dam/opify/config/DataSeed.java
git commit -m "HU-07: datos de prueba para el historial de realizaciones"
```

---

### Paso 2 · `GET /realizaciones/mias`

**Para qué:** el USER ve su propio historial (pantalla U6). Reutilizamos lo que ya existe: `RealizacionRepository.findByUsuarioId`, `RealizacionResumenResponse`, `PageResponse` y `UsuarioActual`.

#### 2a. Crear el service

**Fichero nuevo:** `src/main/java/com/salesianostriana/dam/opify/service/RealizacionHistorialService.java`

```java
package com.salesianostriana.dam.opify.service;

import com.salesianostriana.dam.opify.dto.common.PageResponse;
import com.salesianostriana.dam.opify.dto.realizacion.RealizacionResumenResponse;
import com.salesianostriana.dam.opify.model.Usuario;
import com.salesianostriana.dam.opify.repository.RealizacionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * HU-07: historial de realizaciones (consultar y borrar).
 *
 * Está separado del service de "realizar un test" (HU-06) a propósito: así cada HU
 * tiene sus propios ficheros y no nos pisamos al hacer merge.
 */
@Service
@RequiredArgsConstructor
public class RealizacionHistorialService {

    private final RealizacionRepository realizacionRepository;
    private final UsuarioActual usuarioActual;

    /** U6: realizaciones del usuario actual. El orden (más recientes primero) lo marca el controller. */
    @Transactional(readOnly = true)
    public PageResponse<RealizacionResumenResponse> findMias(Pageable pageable) {
        Usuario yo = usuarioActual.get();
        return PageResponse.of(
                realizacionRepository.findByUsuarioId(yo.getId(), pageable),
                RealizacionResumenResponse::of);
    }
}
```

> **Por qué `@Transactional(readOnly = true)`:** el proyecto tiene `open-in-view=false`, así que las relaciones LAZY (test, usuario) solo se pueden leer dentro de una transacción. El mapeo a DTO se hace aquí, no en el controller.

#### 2b. Crear el controller

**Fichero nuevo:** `src/main/java/com/salesianostriana/dam/opify/controller/RealizacionHistorialController.java`

```java
package com.salesianostriana.dam.opify.controller;

import com.salesianostriana.dam.opify.dto.common.PageResponse;
import com.salesianostriana.dam.opify.dto.realizacion.RealizacionResumenResponse;
import com.salesianostriana.dam.opify.service.RealizacionHistorialService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * HU-07: historial de realizaciones.
 *
 * Las rutas están completas en cada método porque este controller mezcla
 * /realizaciones/... (USER) y /admin/realizaciones (ADMIN).
 * Los @PreAuthorize no hacen nada hasta que la HU-02 active la seguridad por método.
 */
@RestController
@RequiredArgsConstructor
public class RealizacionHistorialController {

    private final RealizacionHistorialService historialService;

    /** U6 · GET /realizaciones/mias?page=0&size=10 (más recientes primero por defecto) */
    @PreAuthorize("hasRole('USER')")
    @GetMapping("/realizaciones/mias")
    public PageResponse<RealizacionResumenResponse> findMias(
            @PageableDefault(size = 10, sort = "fechaInicio", direction = Sort.Direction.DESC) Pageable pageable) {
        return historialService.findMias(pageable);
    }
}
```

**Probar** (arranca con `./mvnw spring-boot:run` y, en **otra terminal**):

```bash
curl -i http://localhost:8080/realizaciones/mias
```

| Qué mirar | Debe salir |
|---|---|
| Primera línea | `HTTP/1.1 200` |
| `"totalElements"` | `3` |
| Orden de `content` | 1º `estado: "EN_CURSO"` (hace 10 min), 2º la del seed original (ayer), 3º la de hace 3 días |
| `"username"` en todas | `"user"` |

Probar la paginación:

```bash
curl -i "http://localhost:8080/realizaciones/mias?size=2"
```

Debe salir `"totalPages": 2`, `"first": true`, `"last": false` y 2 elementos en `content`. Con `?size=2&page=1` sale 1 elemento y `"last": true`.

**Commit:**

```bash
git add src/main/java/com/salesianostriana/dam/opify/service/RealizacionHistorialService.java \
        src/main/java/com/salesianostriana/dam/opify/controller/RealizacionHistorialController.java
git commit -m "HU-07: GET /realizaciones/mias"
```

---

### Paso 3 · `DELETE /realizaciones/{id}`

**Para qué:** borrar una realización (U7 y A13). Regla: **puede borrarla su dueño o un ADMIN**. Si no existe, 404; si es de otro y no eres ADMIN, 403.

#### 3a. Service: imports nuevos

En `RealizacionHistorialService.java`, **añade** estos imports junto a los que ya hay:

```java
import com.salesianostriana.dam.opify.error.EntidadNoEncontradaException;
import com.salesianostriana.dam.opify.model.Realizacion;
import com.salesianostriana.dam.opify.model.Rol;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
```

#### 3b. Service: método `borrar`

**Pega este método dentro de la clase, debajo de `findMias`:**

```java
    /**
     * U7 y A13: borra una realización. Puede hacerlo su dueño o un ADMIN.
     *
     * @throws EntidadNoEncontradaException (404) si no existe
     * @throws ResponseStatusException       (403) si es de otro usuario y quien pregunta no es ADMIN
     */
    @Transactional
    public void borrar(Long id) {
        Realizacion realizacion = realizacionRepository.findById(id)
                .orElseThrow(() -> new EntidadNoEncontradaException("realización", id));

        Usuario yo = usuarioActual.get();
        boolean esAdmin = yo.getRol() == Rol.ADMIN;
        boolean esDueno = realizacion.getUsuario().getId().equals(yo.getId());

        if (!esAdmin && !esDueno) {
            // ResponseStatusException ya sale como Problem Details (lo gestiona Spring), así que no hace
            // falta tocar GlobalExceptionHandler, que es común a todas las HU.
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "No puedes borrar una realización de otro usuario");
        }
        realizacionRepository.delete(realizacion);
    }
```

> **Por qué se busca primero (404) y se comprueban permisos después (403):** así el cliente distingue "no existe" de "existe pero no es tuya". Comparamos por **id** del dueño, no por objeto.
> Al borrar la `Realizacion`, sus `RespuestaUsuario` se borran solas por `cascade = ALL` en la entidad.

#### 3c. Controller: import y método

En `RealizacionHistorialController.java` **añade** el import:

```java
import org.springframework.http.HttpStatus;
```

y **pega este método debajo de `findMias`:**

```java
    /** U7 y A13 · DELETE /realizaciones/{id}: dueño o ADMIN. */
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    @DeleteMapping("/realizaciones/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void borrar(@PathVariable Long id) {
        historialService.borrar(id);
    }
```

**Probar** (reinicia la app: `Ctrl+C` y `./mvnw spring-boot:run`. Como H2 es en memoria, **cada reinicio restaura los datos del seed**).

1. Coge el id de una realización **tuya** (de `user`) con `curl http://localhost:8080/realizaciones/mias`. Llamémosle `ID_MIA`.
2. Coge el id de una de **lucia** con la consola H2 (<http://localhost:8080/h2-console>):
   ```sql
   SELECT r.id, u.username FROM realizacion r JOIN usuario u ON u.id = r.usuario_id;
   ```
   Llamémosle `ID_AJENA`.

| Prueba | Comando | Debe salir |
|---|---|---|
| Borrar una mía | `curl -i -X DELETE http://localhost:8080/realizaciones/ID_MIA` | `HTTP/1.1 204` (sin cuerpo) |
| Ya no está | `curl http://localhost:8080/realizaciones/mias` | `totalElements: 2` |
| Borrar una ajena | `curl -i -X DELETE http://localhost:8080/realizaciones/ID_AJENA` | `HTTP/1.1 403` con un JSON Problem Details (`"status": 403`) |
| No existe | `curl -i -X DELETE http://localhost:8080/realizaciones/99999` | `HTTP/1.1 404` (`"title": "Entidad no encontrada"`) |

> El camino "un ADMIN borra la de otro" **no se puede probar por HTTP** todavía: hasta que se mergee HU-02, el usuario actual es siempre `user` (rol USER). Lo probarás con el token de `admin` cuando se mergee HU-02 (ver el final de la guía).

**Commit:**

```bash
git add src/main/java/com/salesianostriana/dam/opify/service/RealizacionHistorialService.java \
        src/main/java/com/salesianostriana/dam/opify/controller/RealizacionHistorialController.java
git commit -m "HU-07: DELETE /realizaciones/{id} (dueño o ADMIN)"
```

---

### Paso 4 · `GET /admin/realizaciones` con filtros

**Para qué:** el ADMIN ve las realizaciones de todos (pantalla A12), pudiendo filtrar por usuario, por test o por ambos.

#### 4a. Repositorio: dos consultas derivadas

**Fichero:** `src/main/java/com/salesianostriana/dam/opify/repository/RealizacionRepository.java`

**Pega estos dos métodos debajo de `findAllBy(...)` y encima de `existsByTestId(...)`:**

```java
    /** Listado de ADMIN filtrado por test (A12). */
    @EntityGraph("Realizacion.resumen")
    Page<Realizacion> findByTestId(Long testId, Pageable pageable);

    /** Listado de ADMIN filtrado por usuario y por test a la vez (A12). */
    @EntityGraph("Realizacion.resumen")
    Page<Realizacion> findByUsuarioIdAndTestId(Long usuarioId, Long testId, Pageable pageable);
```

No necesitas imports nuevos. Son **consultas derivadas**: Spring Data genera el SQL a partir del nombre del método (`findBy` + `UsuarioId` + `And` + `TestId`). `@EntityGraph` trae test y usuario en la misma consulta para evitar el problema N+1.

#### 4b. Service: import y métodos

En `RealizacionHistorialService.java` **añade** el import:

```java
import org.springframework.data.domain.Page;
```

y **pega estos dos métodos en la clase** (`findAllAdmin` debajo de `findMias`/`borrar`, y `buscar` al final):

```java
    /** A12: realizaciones de todos los usuarios. Los dos filtros son opcionales (null = sin filtrar). */
    @Transactional(readOnly = true)
    public PageResponse<RealizacionResumenResponse> findAllAdmin(Long usuarioId, Long testId, Pageable pageable) {
        return PageResponse.of(buscar(usuarioId, testId, pageable), RealizacionResumenResponse::of);
    }

    private Page<Realizacion> buscar(Long usuarioId, Long testId, Pageable pageable) {
        if (usuarioId != null && testId != null) {
            return realizacionRepository.findByUsuarioIdAndTestId(usuarioId, testId, pageable);
        }
        if (usuarioId != null) {
            return realizacionRepository.findByUsuarioId(usuarioId, pageable);
        }
        if (testId != null) {
            return realizacionRepository.findByTestId(testId, pageable);
        }
        return realizacionRepository.findAllBy(pageable);
    }
```

#### 4c. Controller: método

En `RealizacionHistorialController.java` **pega este método debajo de `borrar`** (no hay imports nuevos: `@RequestParam` entra con `web.bind.annotation.*`):

```java
    /** A12 · GET /admin/realizaciones?usuarioId=2&testId=1&page=0&size=10 (los filtros son opcionales). */
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/realizaciones")
    public PageResponse<RealizacionResumenResponse> findAllAdmin(
            @RequestParam(required = false) Long usuarioId,
            @RequestParam(required = false) Long testId,
            @PageableDefault(size = 10, sort = "fechaInicio", direction = Sort.Direction.DESC) Pageable pageable) {
        return historialService.findAllAdmin(usuarioId, testId, pageable);
    }
```

**Probar** (reinicia la app para recuperar los 5 datos del seed). Mira en H2 los ids de usuarios y tests:

```sql
SELECT id, username FROM usuario;
SELECT id, nombre FROM test;
```

Normalmente `admin=1`, `user=2`, `lucia=3`, pero **comprueba tus ids**. Llamémosles `ID_LUCIA` e `ID_T1` (el primer test, "Constitución…").

| Prueba | Comando | Debe salir |
|---|---|---|
| Todas | `curl "http://localhost:8080/admin/realizaciones"` | `totalElements: 5` |
| Solo de lucia | `curl "http://localhost:8080/admin/realizaciones?usuarioId=ID_LUCIA"` | `totalElements: 2` |
| Solo de un test | `curl "http://localhost:8080/admin/realizaciones?testId=ID_T1"` | `totalElements: 3` (user ×2 y lucia ×1) |
| Usuario y test | `curl "http://localhost:8080/admin/realizaciones?usuarioId=ID_LUCIA&testId=ID_T1"` | `totalElements: 1` |
| Paginación | `curl "http://localhost:8080/admin/realizaciones?size=2"` | `totalPages: 3` |

> Si `/realizaciones/mias` sigue funcionando después de este paso, todo va bien. Mientras la seguridad esté en `permitAll` este endpoint responde a cualquiera: es normal, el `@PreAuthorize` empezará a aplicarse cuando HU-02 active la seguridad por método.

**Commit:**

```bash
git add src/main/java/com/salesianostriana/dam/opify/repository/RealizacionRepository.java \
        src/main/java/com/salesianostriana/dam/opify/service/RealizacionHistorialService.java \
        src/main/java/com/salesianostriana/dam/opify/controller/RealizacionHistorialController.java
git commit -m "HU-07: GET /admin/realizaciones con filtros por usuario y test"
```

---

### Paso 5 · Actualizar el contrato `docs/API.md`

**Fichero:** `docs/API.md` (obligatorio en el equipo: el contrato manda).

**6a.** En la tabla de **Realizaciones**, cambia `⬜` por `✅` en estas tres filas:

```
| ✅ | GET | `/realizaciones/mias` | USER | – | `PageResponse<RealizacionResumenResponse>` | U6 |
| ✅ | DELETE | `/realizaciones/{id}` | dueño o ADMIN | – | 204 | U7, A13 |
| ✅ | GET | `/admin/realizaciones` | ADMIN | – | `PageResponse<RealizacionResumenResponse>` | A12 |
```

**6b.** Justo **debajo de esa tabla** (y antes de `## Favoritos`) añade:

```markdown
**Detalles del historial (HU-07)**

- `GET /realizaciones/mias`: paginado, más recientes primero por defecto (`sort=fechaInicio,desc`). Incluye las que están `EN_CURSO`.
- `GET /admin/realizaciones`: parámetros opcionales `usuarioId` y `testId` (se pueden combinar) además de `page`, `size` y `sort`.
- `DELETE /realizaciones/{id}`: 404 si no existe; **403** si es de otro usuario y quien llama no es ADMIN.
  Borra también sus respuestas. Una realización `EN_CURSO` también se puede borrar.
```

**Commit:**

```bash
git add docs/API.md
git commit -m "HU-07: actualizar docs/API.md"
```

---

## Parte 3 · Revisar antes de subir

```bash
git status                       # nothing to commit, working tree clean
git log --oneline -8             # deben verse tus 5 commits encima de los de develop
git diff origin/develop --stat   # lista de ficheros cambiados: solo los de esta guía
```

`git diff origin/develop --stat` debe mostrar **solo** estos 5 ficheros: `DataSeed.java`, `RealizacionRepository.java`, `RealizacionHistorialService.java`, `RealizacionHistorialController.java` y `docs/API.md`. Si aparece alguno más, revisa qué has tocado sin querer (`git diff <fichero>`).

Checklist rápido de pruebas manuales (con la app reiniciada):

- [ ] `GET /realizaciones/mias` → 3 resultados, la `EN_CURSO` primero.
- [ ] `GET /realizaciones/mias?size=2` → 2 páginas.
- [ ] `DELETE` de una mía → 204 y ya no aparece.
- [ ] `DELETE` de una ajena → 403. `DELETE /realizaciones/99999` → 404.
- [ ] `GET /admin/realizaciones` → 5; con `usuarioId`, `testId` y ambos → 2, 3 y 1.
- [ ] `./mvnw -B verify` → `BUILD SUCCESS`.

---

## Parte 4 · Subir la rama y abrir la Pull Request

```bash
git push -u origin feature/HU-07-historial-realizaciones
```

`-u` enlaza tu rama local con la remota para que luego baste con `git push`.

Después, en GitHub:

1. Entra en el repo `opify-backend` → te saldrá el aviso **"Compare & pull request"** (o ve a *Pull requests → New*).
2. **Base:** `develop` (¡no `main`!) · **Compare:** `feature/HU-07-historial-realizaciones`.
3. Pega en la descripción el contenido de `PR_HU-07_historial-realizaciones.md` (sustituye `Closes #<n>` por el número de la issue de HU-07 de este repo).
4. Espera a que el **CI (job `build`)** esté en verde y pide la aprobación a un compañero.
5. **Tú no mergeas**: el compañero revisa y se mergea con *squash*.
6. Antes de abrir la PR sube tu log de la IA: `ia/molinahejav26-ops/HU-07_2026-12-16.md` (en el mismo repo, mismo commit o uno nuevo).

Si mientras tanto `develop` ha avanzado y GitHub avisa de conflictos:

```bash
git fetch origin
git merge origin/develop        # trae lo nuevo a tu rama
# resuelve conflictos en los ficheros marcados (<<<<<<<  =======  >>>>>>>), luego:
git add <fichero-resuelto>
git commit                      # cierra el merge
git push
```

> Conflicto probable: `DataSeed.java` (si HU-08 también añade su bloque al final). Se resuelve **conservando los dos bloques**.

---

## Parte 5 · Comandos útiles y problemas frecuentes

### Git del día a día

| Quiero... | Comando |
|---|---|
| Ver qué ha cambiado | `git status` y `git diff` |
| Deshacer cambios de un fichero **sin commitear** | `git restore <fichero>` |
| Quitar un fichero del `git add` | `git restore --staged <fichero>` |
| Corregir el último commit (aún sin `push`) | `git add <fichero>` y `git commit --amend --no-edit` |
| Guardar cambios a medias y cambiar de rama | `git stash` / `git stash pop` |
| Ver ramas | `git branch` (locales) · `git branch -a` (todas) |
| Volver a un paso anterior (sin perder commits) | `git log --oneline` y `git switch -c prueba <hash>` |

### Maven

| Quiero... | Comando |
|---|---|
| Arrancar la API (perfil `dev`, H2 + seed) | `./mvnw spring-boot:run` |
| Solo compilar (comprobación rápida tras pegar código) | `./mvnw -q compile` |
| Lo mismo que el CI | `./mvnw -B verify` |

### Si algo falla

| Síntoma | Causa probable y solución |
|---|---|
| `cannot find symbol` en alguna clase | Falta un `import` (o lo pegaste en otro sitio). En IntelliJ, `Alt+Enter` sobre el nombre en rojo. |
| `Port 8080 was already in use` | Hay otra instancia de la app abierta. Párala con `Ctrl+C` o cambia el puerto con `--server.port=8081`. |
| `mvnw: Permission denied` (Linux/Mac) | `chmod +x mvnw` |
| `release version 21 not supported` | Tu Java no es el 21. Revisa `java -version` y el JDK del IDE. |
| `No existe usuario con id user` en las pruebas (404) | No estás en el perfil `dev` (el seed solo corre en `dev`). Arranca sin `prod`. |
| `GET /realizaciones/mias` da 404 | `UsuarioActual` no encuentra `user`: el seed no se ejecutó. Mira el log de arranque. |
| Error `PropertyReferenceException` al pasar `sort=algo` | Estás ordenando por un campo que no existe en `Realizacion`. Usa `fechaInicio`, `nota`, etc. |
| El log del seed dice **1 realización** en vez de 5 | El bloque del Paso 1 está pegado **después** del `log.info`, faltan las 4 llamadas `realizacionSinRespuestas(...)`, o miras una ejecución antigua (para todas las instancias y rearranca). Confírmalo en H2 con `SELECT COUNT(*) FROM realizacion;` (debe dar 5). |
| Los `DELETE` "desaparecen" al reiniciar | Normal: H2 es en memoria, cada arranque recrea el seed. |
| La consola H2 da error en la tabla `test` | Mira el nombre exacto en el panel izquierdo de la consola. |
| `git push` rechazado (`non-fast-forward`) | Tu rama remota tiene commits que tú no tienes: `git pull origin feature/HU-07-historial-realizaciones` y repite. |
| `git push` a `develop` rechazado | Es lo esperado: está protegida. Siempre por Pull Request. |

---

## Apéndice · Código final de referencia

Por si te pierdes, así deben quedar **al terminar el Paso 4** los tres ficheros principales.

### `RealizacionRepository.java`

Solo **añades** los dos métodos marcados con «NUEVO»; el resto ya estaba en `develop`.

```java
package com.salesianostriana.dam.opify.repository;

import com.salesianostriana.dam.opify.model.Realizacion;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RealizacionRepository extends JpaRepository<Realizacion, Long> {

    @EntityGraph("Realizacion.resumen")
    Page<Realizacion> findByUsuarioId(Long usuarioId, Pageable pageable);

    @EntityGraph("Realizacion.resumen")
    Page<Realizacion> findAllBy(Pageable pageable);

    // NUEVO (HU-07)
    /** Listado de ADMIN filtrado por test (A12). */
    @EntityGraph("Realizacion.resumen")
    Page<Realizacion> findByTestId(Long testId, Pageable pageable);

    // NUEVO (HU-07)
    /** Listado de ADMIN filtrado por usuario y por test a la vez (A12). */
    @EntityGraph("Realizacion.resumen")
    Page<Realizacion> findByUsuarioIdAndTestId(Long usuarioId, Long testId, Pageable pageable);

    boolean existsByTestId(Long testId);
}
```

### `RealizacionHistorialService.java`

```java
package com.salesianostriana.dam.opify.service;

import com.salesianostriana.dam.opify.dto.common.PageResponse;
import com.salesianostriana.dam.opify.dto.realizacion.RealizacionResumenResponse;
import com.salesianostriana.dam.opify.error.EntidadNoEncontradaException;
import com.salesianostriana.dam.opify.model.Realizacion;
import com.salesianostriana.dam.opify.model.Rol;
import com.salesianostriana.dam.opify.model.Usuario;
import com.salesianostriana.dam.opify.repository.RealizacionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * HU-07: historial de realizaciones (consultar y borrar).
 *
 * Está separado del service de "realizar un test" (HU-06) a propósito: así cada HU
 * tiene sus propios ficheros y no nos pisamos al hacer merge.
 */
@Service
@RequiredArgsConstructor
public class RealizacionHistorialService {

    private final RealizacionRepository realizacionRepository;
    private final UsuarioActual usuarioActual;

    /** U6: realizaciones del usuario actual. El orden (más recientes primero) lo marca el controller. */
    @Transactional(readOnly = true)
    public PageResponse<RealizacionResumenResponse> findMias(Pageable pageable) {
        Usuario yo = usuarioActual.get();
        return PageResponse.of(
                realizacionRepository.findByUsuarioId(yo.getId(), pageable),
                RealizacionResumenResponse::of);
    }

    /** A12: realizaciones de todos los usuarios. Los dos filtros son opcionales (null = sin filtrar). */
    @Transactional(readOnly = true)
    public PageResponse<RealizacionResumenResponse> findAllAdmin(Long usuarioId, Long testId, Pageable pageable) {
        return PageResponse.of(buscar(usuarioId, testId, pageable), RealizacionResumenResponse::of);
    }

    /**
     * U7 y A13: borra una realización. Puede hacerlo su dueño o un ADMIN.
     *
     * @throws EntidadNoEncontradaException (404) si no existe
     * @throws ResponseStatusException       (403) si es de otro usuario y quien pregunta no es ADMIN
     */
    @Transactional
    public void borrar(Long id) {
        Realizacion realizacion = realizacionRepository.findById(id)
                .orElseThrow(() -> new EntidadNoEncontradaException("realización", id));

        Usuario yo = usuarioActual.get();
        boolean esAdmin = yo.getRol() == Rol.ADMIN;
        boolean esDueno = realizacion.getUsuario().getId().equals(yo.getId());

        if (!esAdmin && !esDueno) {
            // ResponseStatusException ya sale como Problem Details (lo gestiona Spring), así que no hace
            // falta tocar GlobalExceptionHandler, que es común a todas las HU.
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "No puedes borrar una realización de otro usuario");
        }
        realizacionRepository.delete(realizacion);
    }

    private Page<Realizacion> buscar(Long usuarioId, Long testId, Pageable pageable) {
        if (usuarioId != null && testId != null) {
            return realizacionRepository.findByUsuarioIdAndTestId(usuarioId, testId, pageable);
        }
        if (usuarioId != null) {
            return realizacionRepository.findByUsuarioId(usuarioId, pageable);
        }
        if (testId != null) {
            return realizacionRepository.findByTestId(testId, pageable);
        }
        return realizacionRepository.findAllBy(pageable);
    }
}
```

### `RealizacionHistorialController.java`

```java
package com.salesianostriana.dam.opify.controller;

import com.salesianostriana.dam.opify.dto.common.PageResponse;
import com.salesianostriana.dam.opify.dto.realizacion.RealizacionResumenResponse;
import com.salesianostriana.dam.opify.service.RealizacionHistorialService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * HU-07: historial de realizaciones.
 *
 * Las rutas están completas en cada método porque este controller mezcla
 * /realizaciones/... (USER) y /admin/realizaciones (ADMIN).
 * Los @PreAuthorize no hacen nada hasta que la HU-02 active la seguridad por método.
 */
@RestController
@RequiredArgsConstructor
public class RealizacionHistorialController {

    private final RealizacionHistorialService historialService;

    /** U6 · GET /realizaciones/mias?page=0&size=10 (más recientes primero por defecto) */
    @PreAuthorize("hasRole('USER')")
    @GetMapping("/realizaciones/mias")
    public PageResponse<RealizacionResumenResponse> findMias(
            @PageableDefault(size = 10, sort = "fechaInicio", direction = Sort.Direction.DESC) Pageable pageable) {
        return historialService.findMias(pageable);
    }

    /** U7 y A13 · DELETE /realizaciones/{id}: dueño o ADMIN. */
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    @DeleteMapping("/realizaciones/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void borrar(@PathVariable Long id) {
        historialService.borrar(id);
    }

    /** A12 · GET /admin/realizaciones?usuarioId=2&testId=1&page=0&size=10 (los filtros son opcionales). */
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/realizaciones")
    public PageResponse<RealizacionResumenResponse> findAllAdmin(
            @RequestParam(required = false) Long usuarioId,
            @RequestParam(required = false) Long testId,
            @PageableDefault(size = 10, sort = "fechaInicio", direction = Sort.Direction.DESC) Pageable pageable) {
        return historialService.findAllAdmin(usuarioId, testId, pageable);
    }
}
```

---

## Y después, ¿qué?

- **Front de HU-07** (en el repo `opify-frontend`): pantallas U6 y U7 (usuario) y A12 y A13 (admin), reutilizando el paginador y el diálogo de borrado de HU-01. Mismo nombre de rama: `feature/HU-07-historial-realizaciones`. Tiene su propia issue y su propia PR.
- Cuando se mergee **HU-02 (JWT)**, repite las pruebas con el token de `admin` para confirmar que el ADMIN puede borrar la realización de otro y que un USER recibe 403 en `/admin/realizaciones`.
