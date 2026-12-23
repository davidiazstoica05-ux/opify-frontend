# Guía paso a paso · HU-08 · Estadísticas y panel de inicio

Guía para implementar **tú mismo, copiando y pegando poco a poco**, la HU-08. Está dividida en **dos apartados independientes**, cada uno con sus propios pasos, pruebas, commits y Pull Request:

- **[Apartado 1 · Backend](#apartado-1--backend-opify-backend)** (`opify-backend`): un endpoint.
- **[Apartado 2 · Frontend](#apartado-2--frontend-opify-frontend)** (`opify-frontend`): las pantallas U1 y U8.

Haz primero el Backend: el Frontend lo necesita para ver datos.

> **Qué he verificado y qué no**
> - **Front:** el código lo he compilado (desarrollo y producción) y pasado con `npm test -- --watch=false` (**59 tests en verde**, 2 son los tuyos) y Prettier, sobre el `develop` actual (con login JWT incluido). **No lo he visto en un navegador.**
> - **Back:** no se puede arrancar Spring en mi entorno (sin acceso a Maven Central). He comprobado la **sintaxis** con un compilador real y **ejecutado el cálculo** (el método `calcular` del service, tal cual) con los datos del seed actual: de ahí salen los valores de las tablas «Debe salir». No he podido ejecutar el arranque de Spring ni las consultas contra H2: por eso la consulta es una *derivada* sencilla y no una `@Query` (si el nombre de un método estuviese mal, el log de arranque lo diría).
> - **Figma:** **no he podido abrir el Figma** (bloquea el acceso automático) y en los repos no hay capturas de U1 ni de U8. Las pantallas de este documento son una **primera versión funcional**, no una copia fiel del diseño. El **Paso F5** explica cómo pasármelas para ajustarlas «tal cual».

---

## 0 · Estado de Git y cosas que han cambiado (17/12/2026)

`develop` ha avanzado mucho en los dos repos: ya incluye **HU-01, HU-02 (login JWT real), HU-04, HU-06 y HU-10**, entre otras. Para HU-08 esto significa:

| Novedad en `develop` | Qué cambia para ti |
|---|---|
| **Login JWT real** (HU-02) | Todos los endpoints exigen token (salvo `/auth/login` y `/auth/register`). `curl` sin token da **401**. En el front hay que **iniciar sesión** |
| `@EnableMethodSecurity` activo | El `@PreAuthorize("hasRole('USER')")` de tu endpoint **ya se aplica**: con el usuario `admin` darás **403** |
| `UsuarioActual` lee del token | El usuario ya no es siempre `user`: es el que ha iniciado sesión |
| Más datos en el seed | `user` ya tiene más realizaciones de ejemplo, así que **los números de las pruebas** de esta guía son los del seed actual |
| HU-06 y HU-04 | Hay pantallas reales de catálogo y de realizar test: los accesos rápidos de U1 ya no llevan a *Pendiente* en todos los casos |

Tu HU-08 **no depende de ninguna rama pendiente**: las dos ramas se cortan de `develop`.

**Usuarios de prueba** (README del back):

| Usuario | Contraseña | Rol |
|---|---|---|
| `admin` | `admin1234` | ADMIN |
| `user` | `user1234` | USER |
| `lucia` | `lucia1234` | USER |

---

# Apartado 1 · Backend (`opify-backend`)

## 1.1 · Qué vas a construir

Un endpoint, `GET /estadisticas/mias?ultimas=10|20|50`, que devuelve el `EstadisticasResponse` que ya existe en el proyecto:

| Campo | Qué es |
|---|---|
| `totalRealizaciones`, `notaMedia`, `mejorNota` | Resumen de las últimas N realizaciones **finalizadas** (las «en curso» no cuentan) |
| `aciertosTotales`, `fallosTotales`, `enBlancoTotales` | Suma de las N realizaciones |
| `evolucion` | Un punto por realización (`fecha`, `nota`, `testNombre`), de la más **antigua** a la más nueva |
| `porEtiqueta` | Por cada etiqueta: cuántas realizaciones y su nota media, en orden alfabético |

**Ficheros que vas a tocar:**

```
opify-backend/
├── src/main/java/com/salesianostriana/dam/opify/
│   ├── config/DataSeed.java                       (EDITAR: bloque de datos + 1 método)
│   ├── repository/EstadisticasRepository.java     (NUEVO)
│   ├── service/EstadisticasService.java           (NUEVO)
│   └── controller/EstadisticasController.java     (NUEVO)
└── docs/API.md                                    (EDITAR)
```

**No tocas:** `RealizacionRepository`, `SecurityConfig`, `GlobalExceptionHandler`, `UsuarioActual` ni nada de otras HU. El DTO `EstadisticasResponse` ya existe.

**Decisiones de diseño (por si te las preguntan):**

- **Repositorio propio (`EstadisticasRepository`)** en vez de añadir un método a `RealizacionRepository`, que tocan otras HU: así no hay conflictos.
- **El cálculo se hace en Java**, sobre las N realizaciones recientes (como mucho 50), porque cada `Realizacion` ya guarda `nota`, `aciertos`, `fallos` y `enBlanco`. Las etiquetas de cada test se cargan por bloques (`@BatchSize(20)` en `Test.etiquetas`), no una consulta por realización. Es lo más fácil de leer y depurar; si algún día hay que optimizar, se pasa a `GROUP BY` en base de datos sin cambiar el contrato.
- **El bloque de seed va antes de la sección de favoritos**, no al final del método, para que sea un bloque propio y no se mezcle con los de otras HU.

## 1.2 · Git: crear la rama

```bash
cd opify-backend
git fetch origin
git switch develop
git pull origin develop
git switch -c feature/HU-08-estadisticas
git branch --show-current          # feature/HU-08-estadisticas
```

Si tienes cambios sin commitear al cambiar de rama, haz commit o `git stash` antes.

## 1.3 · Paso B1 · Datos de prueba (DataSeed)

**Para qué:** para ver unas gráficas con sentido, `user` necesita un historial largo. El seed de `develop` ya trae algunas realizaciones; añadimos **14 finalizadas más** de `user` (de hace 28 a hace 2 días, con la nota subiendo) para que el filtro 10/20/50 dé resultados distintos.

**Fichero:** `src/main/java/com/salesianostriana/dam/opify/config/DataSeed.java`

**B1a.** Busca esta línea:

```java
        // ---------- Favoritos ----------
```

y **pega justo antes de ella** (encima) este bloque:

```java
        // ---------- HU-08 (Javi): historial largo de "user" para probar las estadísticas ----------
        // 14 realizaciones finalizadas alternando t1 y t2, de hace 28 a hace 2 días, con la nota subiendo.
        // Con la de ayer de arriba "user" tiene 15: así el filtro 10 / 20 / 50 da resultados distintos.
        // Sin respuestas guardadas: sirven para las gráficas, no para la corrección (U5).
        realizacionFinalizada(user, t1, 28, 2.5, 1, 2, 1);
        realizacionFinalizada(user, t2, 26, 3.0, 1, 2, 1);
        realizacionFinalizada(user, t1, 24, 3.5, 2, 2, 0);
        realizacionFinalizada(user, t2, 22, 4.0, 2, 1, 1);
        realizacionFinalizada(user, t1, 20, 4.5, 2, 1, 1);
        realizacionFinalizada(user, t2, 18, 5.0, 2, 1, 1);
        realizacionFinalizada(user, t1, 16, 5.5, 3, 1, 0);
        realizacionFinalizada(user, t2, 14, 6.0, 3, 1, 0);
        realizacionFinalizada(user, t1, 12, 6.5, 3, 0, 1);
        realizacionFinalizada(user, t2, 10, 7.0, 3, 1, 0);
        realizacionFinalizada(user, t1, 8, 7.5, 3, 0, 1);
        realizacionFinalizada(user, t2, 6, 8.0, 3, 0, 1);
        realizacionFinalizada(user, t1, 4, 8.5, 4, 0, 0);
        realizacionFinalizada(user, t2, 2, 9.0, 4, 0, 0);
```

**B1b.** Busca este comentario (es el del método `pregunta(...)`):

```java
    /** Recibe pares (texto, esCorrecta) para no escribir 4 builders por pregunta. */
```

y **pega justo antes de él** este método:

```java
    /**
     * HU-08 (Javi): realización finalizada de ejemplo, sin respuestas, hace "diasAtras" días.
     * Los tests de ejemplo tienen 4 preguntas, así que aciertos + fallos + enBlanco suman 4.
     */
    private void realizacionFinalizada(Usuario usuario, Test test, int diasAtras, double nota,
                                       int aciertos, int fallos, int enBlanco) {
        LocalDateTime inicio = LocalDateTime.now().minusDays(diasAtras);
        realizacionRepository.save(Realizacion.builder()
                .usuario(usuario)
                .test(test)
                .fechaInicio(inicio)
                .fechaFin(inicio.plusMinutes(8))
                .estado(EstadoRealizacion.FINALIZADA)
                .puntuacionObtenida(nota * 4 / 10)
                .puntuacionMaxima(4)
                .nota(nota)
                .aciertos(aciertos).fallos(fallos).enBlanco(enBlanco)
                .build());
    }
```

No hacen falta imports nuevos. No pegues nada al final del fichero.

**Probar:** `./mvnw spring-boot:run` (Windows: `.\mvnw.cmd spring-boot:run`). En el log, **19 realizaciones**:

```
DataSeed: 3 usuarios, ... 19 realizaciones, 2 favoritos
```

(o en la consola H2, `http://localhost:8080/h2-console` con JDBC URL `jdbc:h2:mem:opify`, usuario `sa`: `SELECT COUNT(*) FROM realizacion;` → 19). Para la app con `Ctrl + C`.

**Commit:**

```bash
git add src/main/java/com/salesianostriana/dam/opify/config/DataSeed.java
git commit -m "HU-08: datos de prueba para las estadísticas"
```

## 1.4 · Paso B2 · Repositorio

**Fichero nuevo:** `src/main/java/com/salesianostriana/dam/opify/repository/EstadisticasRepository.java`

```java
package com.salesianostriana.dam.opify.repository;

import com.salesianostriana.dam.opify.model.EstadoRealizacion;
import com.salesianostriana.dam.opify.model.Realizacion;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.repository.Repository;

import java.util.List;

/**
 * HU-08: consultas de solo lectura para las estadísticas.
 *
 * Es un repositorio aparte (y no métodos nuevos en RealizacionRepository) para que cada HU
 * tenga sus propios ficheros y no nos pisemos al hacer merge.
 */
public interface EstadisticasRepository extends Repository<Realizacion, Long> {

    /**
     * Realizaciones de un usuario en un estado concreto. Cuántas y en qué orden lo decide el
     * Pageable (p. ej. las 10 últimas: PageRequest.of(0, 10, Sort.by(DESC, "fechaInicio"))).
     * El grafo trae el test de cada realización en la misma consulta.
     */
    @EntityGraph("Realizacion.resumen")
    List<Realizacion> findByUsuarioIdAndEstado(Long usuarioId, EstadoRealizacion estado, Pageable pageable);
}
```

> Es una consulta derivada: Spring Data lee el nombre del método (`findBy` + `UsuarioId` + `And` + `Estado`) y genera el SQL. El `Pageable` hace dos trabajos: poner el límite (las N últimas) y el orden. Es un `Repository` (no `JpaRepository`) a propósito: solo expone lo que necesitamos.

**Probar que compila:** `./mvnw -q compile`. Si el nombre de un método estuviera mal escrito, la app no arrancaría y el log diría `No property '...' found for type 'Realizacion'`.

**Commit:**

```bash
git add src/main/java/com/salesianostriana/dam/opify/repository/EstadisticasRepository.java
git commit -m "HU-08: EstadisticasRepository"
```

## 1.5 · Paso B3 · Service

**Fichero nuevo:** `src/main/java/com/salesianostriana/dam/opify/service/EstadisticasService.java`

```java
package com.salesianostriana.dam.opify.service;

import com.salesianostriana.dam.opify.dto.estadisticas.EstadisticasResponse;
import com.salesianostriana.dam.opify.dto.estadisticas.EstadisticasResponse.EstadisticaEtiqueta;
import com.salesianostriana.dam.opify.dto.estadisticas.EstadisticasResponse.PuntoEvolucion;
import com.salesianostriana.dam.opify.error.PeticionIncorrectaException;
import com.salesianostriana.dam.opify.model.EstadoRealizacion;
import com.salesianostriana.dam.opify.model.Etiqueta;
import com.salesianostriana.dam.opify.model.Realizacion;
import com.salesianostriana.dam.opify.model.Usuario;
import com.salesianostriana.dam.opify.repository.EstadisticasRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.DoubleSummaryStatistics;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;

/**
 * HU-08: estadísticas del usuario actual para el panel de inicio (U1) y la pantalla U8.
 *
 * Solo cuentan las realizaciones FINALIZADAS: una en curso todavía no tiene nota.
 * Los datos ya vienen calculados en cada Realizacion (nota, aciertos, fallos...), así que aquí
 * solo se agrupan y se promedian las últimas N; no hace falta recorrer las respuestas.
 */
@Service
@RequiredArgsConstructor
public class EstadisticasService {

    /** Valores que ofrece el filtro de U1 y U8. */
    private static final Set<Integer> ULTIMAS_PERMITIDAS = Set.of(10, 20, 50);

    private final EstadisticasRepository estadisticasRepository;
    private final UsuarioActual usuarioActual;

    /**
     * @param ultimas cuántas realizaciones finalizadas recientes se tienen en cuenta (10, 20 o 50)
     * @throws PeticionIncorrectaException (400) si ultimas no es uno de los valores permitidos
     */
    @Transactional(readOnly = true)
    public EstadisticasResponse findMias(int ultimas) {
        if (!ULTIMAS_PERMITIDAS.contains(ultimas)) {
            throw new PeticionIncorrectaException("El parámetro ultimas debe ser 10, 20 o 50");
        }
        Usuario yo = usuarioActual.get();

        // Las N más recientes, de la más nueva a la más antigua
        List<Realizacion> recientes = new ArrayList<>(estadisticasRepository.findByUsuarioIdAndEstado(
                yo.getId(),
                EstadoRealizacion.FINALIZADA,
                PageRequest.of(0, ultimas, Sort.by(Sort.Direction.DESC, "fechaInicio"))));

        // La gráfica de evolución se dibuja de izquierda (la más antigua) a derecha (la más nueva)
        Collections.reverse(recientes);
        return calcular(recientes);
    }

    /** Recibe las realizaciones ya ordenadas de más antigua a más nueva. */
    private EstadisticasResponse calcular(List<Realizacion> realizaciones) {
        DoubleSummaryStatistics notas = new DoubleSummaryStatistics();
        long aciertos = 0;
        long fallos = 0;
        long enBlanco = 0;
        List<PuntoEvolucion> evolucion = new ArrayList<>();
        // TreeMap: las etiquetas salen siempre en orden alfabético
        Map<String, DoubleSummaryStatistics> notasPorEtiqueta = new TreeMap<>();

        for (Realizacion r : realizaciones) {
            notas.accept(r.getNota());
            aciertos += r.getAciertos();
            fallos += r.getFallos();
            enBlanco += r.getEnBlanco();
            evolucion.add(new PuntoEvolucion(r.getFechaInicio(), r.getNota(), r.getTest().getNombre()));

            // Cada realización cuenta una vez en cada etiqueta de su test
            for (Etiqueta etiqueta : r.getTest().getEtiquetas()) {
                notasPorEtiqueta
                        .computeIfAbsent(etiqueta.getNombre(), nombre -> new DoubleSummaryStatistics())
                        .accept(r.getNota());
            }
        }

        List<EstadisticaEtiqueta> porEtiqueta = new ArrayList<>();
        notasPorEtiqueta.forEach((nombre, estadisticas) ->
                porEtiqueta.add(new EstadisticaEtiqueta(nombre, estadisticas.getCount(), redondear(estadisticas.getAverage()))));

        // Sin realizaciones, DoubleSummaryStatistics daría un máximo de -Infinity: se devuelve 0
        boolean hayDatos = notas.getCount() > 0;
        return new EstadisticasResponse(
                notas.getCount(),
                hayDatos ? redondear(notas.getAverage()) : 0,
                hayDatos ? notas.getMax() : 0,
                aciertos,
                fallos,
                enBlanco,
                evolucion,
                porEtiqueta);
    }

    /** Dos decimales, para que el JSON no devuelva cosas como 6.716999999. */
    private static double redondear(double valor) {
        return Math.round(valor * 100.0) / 100.0;
    }
}
```

> **Cosas a fijarte:**
> - `findMias` valida `ultimas` (10, 20 o 50). Cualquier otro valor lanza `PeticionIncorrectaException`, que el proyecto ya traduce a **400**.
> - La consulta devuelve las N más **recientes** (orden descendente) y se le da la vuelta con `Collections.reverse` para que `evolucion` salga de la más antigua a la más nueva, que es como se dibuja una línea.
> - Sin realizaciones, `DoubleSummaryStatistics.getMax()` devolvería `-Infinity`; por eso se controla `hayDatos` y se devuelve 0.
> - `redondear` evita que el JSON salga con decimales como `6.716999999`.
> - `@Transactional(readOnly = true)`: el proyecto tiene `open-in-view=false`, así que las etiquetas del test (carga perezosa) solo se pueden leer dentro de una transacción.

**Probar que compila:** `./mvnw -q compile`.

**Commit:**

```bash
git add src/main/java/com/salesianostriana/dam/opify/service/EstadisticasService.java
git commit -m "HU-08: EstadisticasService (resumen, evolución y por etiqueta)"
```

## 1.6 · Paso B4 · Controller

**Fichero nuevo:** `src/main/java/com/salesianostriana/dam/opify/controller/EstadisticasController.java`

```java
package com.salesianostriana.dam.opify.controller;

import com.salesianostriana.dam.opify.dto.estadisticas.EstadisticasResponse;
import com.salesianostriana.dam.opify.service.EstadisticasService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * HU-08: estadísticas del usuario actual.
 * El @PreAuthorize no hace nada hasta que la HU-02 active la seguridad por método.
 */
@RestController
@RequiredArgsConstructor
public class EstadisticasController {

    private final EstadisticasService estadisticasService;

    /** U1 y U8 · GET /estadisticas/mias?ultimas=10 (solo vale 10, 20 o 50; por defecto 10). */
    @PreAuthorize("hasRole('USER')")
    @GetMapping("/estadisticas/mias")
    public EstadisticasResponse findMias(@RequestParam(defaultValue = "10") int ultimas) {
        return estadisticasService.findMias(ultimas);
    }
}
```

### Probar (ahora hace falta iniciar sesión)

Arranca la app (`./mvnw spring-boot:run`) y, en **otra terminal**, haz login como `user`:

```bash
curl -s -X POST http://localhost:8080/auth/login -H "Content-Type: application/json" -d '{"username":"user","password":"user1234"}'
```

La respuesta lleva un campo `"token": "eyJ..."`. **Cópialo** (sin las comillas) y guárdalo en una variable:

```bash
# Git Bash / Linux / Mac
TOKEN=eyJ...pega_aqui_el_token...
```

```powershell
# PowerShell
$TOKEN="eyJ...pega_aqui_el_token..."
```

Ahora cada llamada lleva la cabecera `Authorization: Bearer <token>` (en PowerShell usa `curl.exe` y `$TOKEN` igual). El token caduca a las 8 h.

```bash
curl -i -H "Authorization: Bearer $TOKEN" http://localhost:8080/estadisticas/mias
```

| Qué mirar | Debe salir (por defecto `ultimas=10`) |
|---|---|
| Primera línea | `HTTP/1.1 200` |
| `totalRealizaciones` | `10` |
| `notaMedia` / `mejorNota` | `6.97` / `9.0` |
| `aciertosTotales` / `fallosTotales` / `enBlancoTotales` | `31` / `5` / `4` |
| `evolucion` (campo `nota` de cada punto, en orden) | `5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 7.5, 9.0, 4.17` (la de ayer, la más reciente, es la última) |
| `porEtiqueta` | `Constitución` (5 · 6.43), `Estatuto de Andalucía` (5 · 7.5), `Fácil` (5 · 6.43), `Medio` (5 · 7.5) |

Más pruebas:

| Prueba | Comando | Debe salir |
|---|---|---|
| Las 20 últimas | `curl -H "Authorization: Bearer $TOKEN" "http://localhost:8080/estadisticas/mias?ultimas=20"` | `totalRealizaciones: 16`, `notaMedia: 5.76`, `mejorNota: 9.0`, aciertos/fallos/en blanco `41/14/9`; etiquetas con 8 realizaciones cada una: `Constitución` 5.33, `Estatuto de Andalucía` 6.19, `Fácil` 5.33, `Medio` 6.19 |
| Las 50 últimas | igual con `?ultimas=50` | Igual que con 20 (solo hay 16 finalizadas) |
| Valor no permitido | `curl -i -H "Authorization: Bearer $TOKEN" "http://localhost:8080/estadisticas/mias?ultimas=7"` | `HTTP/1.1 400` con `detail: "El parámetro ultimas debe ser 10, 20 o 50"` |
| Valor no numérico | `...?ultimas=abc` | `HTTP/1.1 400` |
| Sin token | `curl -i http://localhost:8080/estadisticas/mias` | `HTTP/1.1 401` |
| Con el token de `admin` | haz login con `admin` / `admin1234` y repite | `HTTP/1.1 403` (el endpoint es solo para USER) |

> Los números son los de un arranque recién hecho con el seed de `develop` más tu bloque. Si has hecho tests desde la app, habrá realizaciones nuevas y los totales cambiarán: reinicia el back para volver a los datos de partida (H2 es en memoria).

**Commit:**

```bash
git add src/main/java/com/salesianostriana/dam/opify/controller/EstadisticasController.java
git commit -m "HU-08: GET /estadisticas/mias"
```

## 1.7 · Paso B5 · Contrato `docs/API.md`

**B5a.** En la tabla de **Estadísticas y panel**, sustituye la fila de `/estadisticas/mias`:

```
| ⬜ | GET | `/estadisticas/mias` | USER | – | `EstadisticasResponse` | U1, U8 |
```

por:

```
| ✅ | GET | `/estadisticas/mias?ultimas=10` | USER | – | `EstadisticasResponse` | U1, U8 |
```

**B5b.** Justo **debajo de esa tabla** (y antes de `## Usuarios (gestión ADMIN)`) añade:

```markdown
**Detalles de las estadísticas (HU-08)**

- `ultimas` solo admite **10, 20 o 50** (por defecto 10); cualquier otro valor da **400**. Se tienen en cuenta las últimas N realizaciones **finalizadas** del usuario (las que están en curso no cuentan).
- `evolucion` va ordenada de la **más antigua a la más nueva** (lista para pintarla de izquierda a derecha).
- `porEtiqueta` va en orden alfabético; cada realización cuenta una vez en cada etiqueta de su test.
- Sin realizaciones finalizadas devuelve todo a 0 y las dos listas vacías (no da error).
- `notaMedia` y la nota media de cada etiqueta vienen redondeadas a 2 decimales.
```

**Commit:**

```bash
git add docs/API.md
git commit -m "HU-08: actualizar docs/API.md"
```

## 1.8 · Comprobaciones finales del backend

```bash
git status                       # working tree clean
git diff origin/develop --stat   # solo: API.md, DataSeed.java y los 3 ficheros nuevos
./mvnw -B verify                 # lo mismo que el CI → BUILD SUCCESS
```

## 1.9 · Subir y abrir la Pull Request del backend

```bash
git push -u origin feature/HU-08-estadisticas
```

En GitHub (repo `opify-backend`): **Base `develop`** · Compare `feature/HU-08-estadisticas`. Pega en la descripción `PR_HU-08_estadisticas_back.md` y sustituye `Closes #<n>` por el número de la issue de HU-08 de este repo. Sube también tu log de la IA (`ia/molinahejav26-ops/HU-08_2026-12-17.md`) en el mismo repo. **Tú no mergeas.**

Si GitHub avisa de conflictos: `git fetch origin` y `git merge origin/develop`; en `DataSeed.java` y `API.md` conserva **los dos lados**; después `git add`, `git commit` y `git push`.

## 1.10 · Problemas frecuentes (backend)

| Síntoma | Causa probable y solución |
|---|---|
| El log del seed dice **5 realizaciones** en vez de 19 | El bloque del B1a está **después** del `log.info`, faltan las llamadas, o miras una ejecución antigua (para todas las instancias y rearranca) |
| `No property 'xxx' found for type 'Realizacion'` al arrancar | Nombre mal escrito en `EstadisticasRepository`: debe ser `findByUsuarioIdAndEstado` |
| `cannot find symbol` en el service | Falta un `import`; en IntelliJ `Alt+Enter` sobre el nombre en rojo |
| `401` en todas las llamadas | Falta la cabecera `Authorization: Bearer ...` o el token ha caducado (vuelve a hacer login) |
| `403` con el usuario `user` | Has copiado el token de `admin`. El endpoint es solo para USER |
| `400` sin tocar nada | `ultimas` con un valor distinto de 10, 20 o 50 |
| Todo a 0 y listas vacías | El usuario del token no tiene realizaciones finalizadas |
| `mvnw: Permission denied` (Linux/Mac) | `chmod +x mvnw` |

---

# Apartado 2 · Frontend (`opify-frontend`)

## 2.1 · Qué vas a construir

| Pantalla | Ruta | Qué hace (primera versión, pendiente de ajustar al Figma) |
|---|---|---|
| **U1** Inicio | `/app/inicio` | Tarjeta de aciertos/fallos/en blanco con barra, filtro 10/20/50 y accesos rápidos |
| **U8** Estadísticas | `/app/estadisticas` | Filtro 10/20/50, tres cifras de resumen y tres gráficas: evolución (línea), por etiqueta (barras) y aciertos/fallos/en blanco (donut) |

**Ficheros que vas a tocar:**

```
opify-frontend/
├── package.json y package-lock.json               (EDITAR: ng2-charts y chart.js, con npm)
└── src/app/
    ├── app.routes.ts                              (EDITAR: solo 2 loadComponent)
    ├── core/services/estadisticas.ts y .spec.ts   (NUEVOS)
    └── pages/user/
        ├── inicio/            inicio.ts .html .scss          (NUEVA carpeta)
        └── mis-estadisticas/  mis-estadisticas.ts .html .scss (NUEVA carpeta)
```

**No tocas:** `core/models` (el DTO `EstadisticasResponse` ya existe), `shared/*`, `layout/*`, guards ni interceptor.

## 2.2 · Git: crear la rama

```bash
cd opify-frontend
git fetch origin
git switch develop
git pull origin develop
git switch -c feature/HU-08-estadisticas
git branch --show-current          # feature/HU-08-estadisticas
npm ci
```

## 2.3 · Paso F0 · Dependencias y arranque

```bash
npm install ng2-charts chart.js
```

Añade `ng2-charts` y `chart.js` a `package.json` y a `package-lock.json`. Comprueba que en `package.json` aparecen, dentro de `dependencies`:

```json
    "chart.js": "^4.6.3",
    "ng2-charts": "^11.0.0",
```

> `ng2-charts` 11 es la versión compatible con Angular 22. Haz este paso **solo** y con un commit propio: `package.json` y el lock son los ficheros que más conflictos dan.

```bash
git add package.json package-lock.json
git commit -m "HU-08 front: añadir ng2-charts y chart.js"
```

Arranca el back **desde tu rama de HU-08** (con tu seed) y el front:

```bash
# Terminal 1 (opify-backend, rama feature/HU-08-estadisticas)
./mvnw spring-boot:run

# Terminal 2 (opify-frontend)
npm start
```

Abre <http://localhost:4200> e **inicia sesión como `user` / `user1234`**: te lleva a `/app/inicio`, que ahora mismo carga la página *Pendiente*. Es lo normal antes de empezar. (Con `admin` entrarías en la zona de administración y `/app/...` te sacaría: las pantallas de HU-08 son solo para USER.)

## 2.4 · Paso F1 · Servicio `Estadisticas`

**Fichero nuevo:** `src/app/core/services/estadisticas.ts`

```ts
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { EstadisticasResponse } from '../models';

/** Los únicos valores que admite el back en ?ultimas= (el filtro de U1 y U8). */
export const OPCIONES_ULTIMAS = [10, 20, 50] as const;

/** Llamadas a la API de estadísticas (HU-08: U1 y U8). */
@Injectable({ providedIn: 'root' })
export class Estadisticas {
  private readonly http = inject(HttpClient);

  /** Estadísticas del usuario actual, calculadas con sus últimas N realizaciones finalizadas. */
  mias(ultimas: number): Observable<EstadisticasResponse> {
    const params = new HttpParams().set('ultimas', ultimas);
    return this.http.get<EstadisticasResponse>(`${environment.apiUrl}/estadisticas/mias`, {
      params,
    });
  }
}
```

> `OPCIONES_ULTIMAS` es el filtro 10/20/50: lo usan las dos pantallas y coincide con lo que acepta el back. El token JWT lo añade solo el interceptor de HU-02: no tienes que hacer nada.

**Fichero nuevo (test):** `src/app/core/services/estadisticas.spec.ts`

```ts
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { EstadisticasResponse } from '../models';
import { Estadisticas } from './estadisticas';

describe('Estadisticas', () => {
  let service: Estadisticas;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Estadisticas);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('mias pide /estadisticas/mias con el número de realizaciones', () => {
    service.mias(20).subscribe();

    const req = http.expectOne((r) => r.url === `${environment.apiUrl}/estadisticas/mias`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('ultimas')).toBe('20');
    req.flush({});
  });

  it('mias devuelve lo que responde el back', () => {
    const respuesta: EstadisticasResponse = {
      totalRealizaciones: 2,
      notaMedia: 6.5,
      mejorNota: 8,
      aciertosTotales: 5,
      fallosTotales: 2,
      enBlancoTotales: 1,
      evolucion: [],
      porEtiqueta: [],
    };
    let recibido: EstadisticasResponse | undefined;

    service.mias(10).subscribe((datos) => (recibido = datos));
    http.expectOne((r) => r.url === `${environment.apiUrl}/estadisticas/mias`).flush(respuesta);

    expect(recibido).toEqual(respuesta);
  });
});
```

**Probar:** `npm test -- --watch=false` → todo en verde y `estadisticas.spec.ts (2 tests)`.

**Commit:**

```bash
git add src/app/core/services/estadisticas.ts src/app/core/services/estadisticas.spec.ts
git commit -m "HU-08 front: servicio Estadisticas"
```

## 2.5 · Paso F2 · Pantalla U8 «Estadísticas»

**Para qué:** las tres gráficas. Usa `ng2-charts`: la directiva `baseChart` se pone en un `<canvas>` y recibe `type`, `data` y `options`. Los datos de cada gráfica son `computed` de la *signal* `datos`, así que se redibujan solos al cambiar el filtro.

Crea la carpeta `src/app/pages/user/mis-estadisticas/` con **tres ficheros**.

### F2a · `mis-estadisticas.ts`

```ts
import { formatDate } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ChartConfiguration, ChartData } from 'chart.js';
import { BaseChartDirective, provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { EstadisticasResponse } from '../../../core/models';
import { Estadisticas, OPCIONES_ULTIMAS } from '../../../core/services/estadisticas';

// Mismos colores que los tokens de src/styles/_tokens.scss (Chart.js necesita el valor, no la variable)
const COLOR_PRIMARIO = '#007932';
const COLOR_ACIERTO = '#368f3f';
const COLOR_FALLO = '#d92d20';
const COLOR_EN_BLANCO = '#c4c4c4';

/** U8: estadísticas del usuario con tres gráficas (evolución, por etiqueta y aciertos/fallos). */
@Component({
  selector: 'app-mis-estadisticas',
  imports: [BaseChartDirective],
  // Registra los tipos de gráfica de Chart.js (línea, barras, donut) para esta pantalla
  providers: [provideCharts(withDefaultRegisterables())],
  templateUrl: './mis-estadisticas.html',
  styleUrl: './mis-estadisticas.scss',
})
export class MisEstadisticas implements OnInit {
  private readonly estadisticas = inject(Estadisticas);
  private readonly avisos = inject(Avisos);

  readonly opciones = OPCIONES_ULTIMAS;
  /** Cuántas realizaciones recientes se tienen en cuenta (filtro 10 / 20 / 50). */
  readonly ultimas = signal<number>(OPCIONES_ULTIMAS[0]);
  /** Lo que devuelve el back. null hasta que llega la primera respuesta. */
  readonly datos = signal<EstadisticasResponse | null>(null);

  readonly hayDatos = computed(() => (this.datos()?.totalRealizaciones ?? 0) > 0);

  /** Línea: la nota de cada realización, de la más antigua a la más nueva. */
  readonly evolucion = computed<ChartData<'line'>>(() => {
    const puntos = this.datos()?.evolucion ?? [];
    return {
      labels: puntos.map((p) => formatDate(p.fecha, 'dd/MM', 'en-US')),
      datasets: [
        {
          label: 'Nota',
          data: puntos.map((p) => p.nota),
          borderColor: COLOR_PRIMARIO,
          backgroundColor: COLOR_PRIMARIO,
          tension: 0.3,
        },
      ],
    };
  });

  /** Barras: nota media de cada etiqueta. */
  readonly porEtiqueta = computed<ChartData<'bar'>>(() => {
    const etiquetas = this.datos()?.porEtiqueta ?? [];
    return {
      labels: etiquetas.map((e) => e.etiqueta),
      datasets: [
        {
          label: 'Nota media',
          data: etiquetas.map((e) => e.notaMedia),
          backgroundColor: COLOR_PRIMARIO,
        },
      ],
    };
  });

  /** Donut: total de aciertos, fallos y preguntas en blanco. */
  readonly resultados = computed<ChartData<'doughnut'>>(() => {
    const d = this.datos();
    return {
      labels: ['Aciertos', 'Fallos', 'En blanco'],
      datasets: [
        {
          data: [d?.aciertosTotales ?? 0, d?.fallosTotales ?? 0, d?.enBlancoTotales ?? 0],
          backgroundColor: [COLOR_ACIERTO, COLOR_FALLO, COLOR_EN_BLANCO],
        },
      ],
    };
  });

  /** Las notas van de 0 a 10; al pasar el ratón por un punto se ve de qué test es. */
  readonly opcionesEvolucion: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    scales: { y: { min: 0, max: 10 } },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          afterLabel: (punto) => this.datos()?.evolucion[punto.dataIndex]?.testNombre ?? '',
        },
      },
    },
  };

  readonly opcionesPorEtiqueta: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    scales: { y: { min: 0, max: 10 } },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          afterLabel: (barra) =>
            `${this.datos()?.porEtiqueta[barra.dataIndex]?.realizaciones ?? 0} realizaciones`,
        },
      },
    },
  };

  readonly opcionesResultados: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' } },
  };

  ngOnInit(): void {
    this.cargar();
  }

  cambiarUltimas(valor: number): void {
    this.ultimas.set(valor);
    this.cargar();
  }

  private cargar(): void {
    this.estadisticas.mias(this.ultimas()).subscribe({
      next: (respuesta) => this.datos.set(respuesta),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }
}
```

> **Cosas a fijarte:**
> - `providers: [provideCharts(withDefaultRegisterables())]` registra los tipos de gráfica de Chart.js en esta pantalla. Sin él, las gráficas dan error al dibujarse.
> - Los colores están como valores `#...` (los mismos que `_tokens.scss`) porque Chart.js pinta en un canvas y no entiende `var(--color-...)`.
> - Las dos gráficas con nota fijan el eje Y de 0 a 10.
> - El `tooltip.callbacks.afterLabel` añade al pasar el ratón el nombre del test (línea) o el número de realizaciones (barras).

### F2b · `mis-estadisticas.html`

```html
<section class="estadisticas">
  <header class="estadisticas__cabecera">
    <h1>Estadísticas</h1>

    <div class="campo estadisticas__filtro">
      <label for="filtro-ultimas">Últimas realizaciones</label>
      <select #filtro id="filtro-ultimas" (change)="cambiarUltimas(+filtro.value)">
        @for (n of opciones; track n) {
          <option [value]="n" [selected]="n === ultimas()">{{ n }}</option>
        }
      </select>
    </div>
  </header>

  @if (datos(); as d) {
    @if (hayDatos()) {
      <div class="estadisticas__resumen">
        <div class="estadisticas__dato">
          <span class="texto-secundario">Realizaciones</span>
          <strong>{{ d.totalRealizaciones }}</strong>
        </div>
        <div class="estadisticas__dato">
          <span class="texto-secundario">Nota media</span>
          <strong>{{ d.notaMedia }}</strong>
        </div>
        <div class="estadisticas__dato">
          <span class="texto-secundario">Mejor nota</span>
          <strong>{{ d.mejorNota }}</strong>
        </div>
      </div>

      <div class="estadisticas__grafica estadisticas__grafica--ancha">
        <h2>Evolución de la nota</h2>
        <div class="estadisticas__lienzo">
          <canvas baseChart type="line" [data]="evolucion()" [options]="opcionesEvolucion"></canvas>
        </div>
      </div>

      <div class="estadisticas__grafica">
        <h2>Nota media por etiqueta</h2>
        <div class="estadisticas__lienzo">
          <canvas
            baseChart
            type="bar"
            [data]="porEtiqueta()"
            [options]="opcionesPorEtiqueta"
          ></canvas>
        </div>
      </div>

      <div class="estadisticas__grafica">
        <h2>Aciertos, fallos y en blanco</h2>
        <div class="estadisticas__lienzo">
          <canvas
            baseChart
            type="doughnut"
            [data]="resultados()"
            [options]="opcionesResultados"
          ></canvas>
        </div>
      </div>
    } @else {
      <p class="texto-secundario">
        Todavía no has terminado ningún test: aquí verás tu progreso cuando termines el primero.
      </p>
    }
  }
</section>
```

### F2c · `mis-estadisticas.scss`

```scss
.estadisticas {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-5);

  &__cabecera {
    grid-column: 1 / -1;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: var(--space-4);
  }

  &__filtro {
    width: 200px;
  }

  &__resumen {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-4);
  }

  &__dato {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    padding: var(--space-4);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);

    strong {
      font: var(--font-h1);
    }
  }

  &__grafica {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding: var(--space-4);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);

    &--ancha {
      grid-column: 1 / -1;
    }
  }

  // Chart.js se adapta al tamaño de este contenedor: necesita una altura fija
  &__lienzo {
    position: relative;
    height: 280px;
  }
}
```

> Chart.js se adapta al tamaño de su contenedor: por eso `__lienzo` tiene una **altura fija** (280px). Sin ella, la gráfica se queda con altura 0 o crece sin parar.

### F2d · Enganchar la ruta

**Fichero:** `src/app/app.routes.ts`. Dentro del bloque `path: 'app'`, busca la línea:

```ts
      { path: 'estadisticas', loadComponent: pendiente, data: { pantalla: 'U8 · Estadísticas' } },
```

y **sustitúyela** por:

```ts
      {
        path: 'estadisticas',
        loadComponent: () =>
          import('./pages/user/mis-estadisticas/mis-estadisticas').then((m) => m.MisEstadisticas),
        data: { pantalla: 'U8 · Estadísticas' },
      },
```

**Probar** en <http://localhost:4200/app/estadisticas> (sesión iniciada como `user`, back de la rama HU-08 arrancado):

| Qué compruebas | Debe verse |
|---|---|
| Resumen | Tres tarjetas: **10** realizaciones, nota media **6.97**, mejor nota **9** |
| Línea «Evolución de la nota» | **10 puntos**: 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 7.5, 9 y, al final, 4.17 (la de ayer). Al pasar el ratón, la nota y el nombre del test |
| Barras «Nota media por etiqueta» | **4 barras**: Constitución (6.43), Estatuto de Andalucía (7.5), Fácil (6.43), Medio (7.5). Al pasar el ratón: «5 realizaciones» |
| Donut | Verde **31**, rojo **5**, gris **4** (aciertos, fallos, en blanco) y leyenda debajo |
| Filtro → **20** | Cambia a **16** realizaciones, nota media **5.76**, línea de 16 puntos, donut `41/14/9` |
| Filtro → **50** | Igual que 20 (solo hay 16 finalizadas) |
| Back parado y recarga | Aviso rojo con el error, sin romper la pantalla |

**Commit:**

```bash
git add src/app/pages/user/mis-estadisticas src/app/app.routes.ts
git commit -m "HU-08 front: pantalla U8 Estadísticas con gráficas"
```

## 2.6 · Paso F3 · Pantalla U1 «Inicio»

**Para qué:** el panel de entrada: tarjeta de aciertos/fallos con filtro 10/20/50 y accesos rápidos. Sin gráficas de Chart.js: la barra es CSS (tres `span` con ancho en %).

Crea la carpeta `src/app/pages/user/inicio/` con **tres ficheros**.

### F3a · `inicio.ts`

```ts
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { EstadisticasResponse } from '../../../core/models';
import { Estadisticas, OPCIONES_ULTIMAS } from '../../../core/services/estadisticas';

/** U1: panel de inicio con el resumen de aciertos y fallos y los accesos rápidos. */
@Component({
  selector: 'app-inicio',
  imports: [RouterLink],
  templateUrl: './inicio.html',
  styleUrl: './inicio.scss',
})
export class Inicio implements OnInit {
  private readonly estadisticas = inject(Estadisticas);
  private readonly avisos = inject(Avisos);

  readonly opciones = OPCIONES_ULTIMAS;
  /** Cuántas realizaciones recientes se tienen en cuenta (filtro 10 / 20 / 50). */
  readonly ultimas = signal<number>(OPCIONES_ULTIMAS[0]);
  /** Lo que devuelve el back. null hasta que llega la primera respuesta. */
  readonly datos = signal<EstadisticasResponse | null>(null);

  readonly hayDatos = computed(() => (this.datos()?.totalRealizaciones ?? 0) > 0);

  /** Qué parte de la barra ocupa cada resultado, en %. Con 0 preguntas contestadas, todo a 0. */
  readonly porcentajes = computed(() => {
    const d = this.datos();
    const total = (d?.aciertosTotales ?? 0) + (d?.fallosTotales ?? 0) + (d?.enBlancoTotales ?? 0);
    if (d === null || total === 0) {
      return { aciertos: 0, fallos: 0, enBlanco: 0 };
    }
    return {
      aciertos: (d.aciertosTotales / total) * 100,
      fallos: (d.fallosTotales / total) * 100,
      enBlanco: (d.enBlancoTotales / total) * 100,
    };
  });

  /** Los accesos rápidos llevan a las pantallas del menú lateral. */
  readonly accesos = [
    { texto: 'Catálogo de tests', enlace: '/app/tests' },
    { texto: 'Mis realizaciones', enlace: '/app/realizaciones' },
    { texto: 'Estadísticas', enlace: '/app/estadisticas' },
    { texto: 'Mis favoritos', enlace: '/app/favoritos' },
  ];

  ngOnInit(): void {
    this.cargar();
  }

  cambiarUltimas(valor: number): void {
    this.ultimas.set(valor);
    this.cargar();
  }

  private cargar(): void {
    this.estadisticas.mias(this.ultimas()).subscribe({
      next: (respuesta) => this.datos.set(respuesta),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }
}
```

### F3b · `inicio.html`

```html
<section class="inicio">
  <header class="inicio__cabecera">
    <h1>Inicio</h1>

    <div class="campo inicio__filtro">
      <label for="filtro-ultimas">Últimas realizaciones</label>
      <select #filtro id="filtro-ultimas" (change)="cambiarUltimas(+filtro.value)">
        @for (n of opciones; track n) {
          <option [value]="n" [selected]="n === ultimas()">{{ n }}</option>
        }
      </select>
    </div>
  </header>

  @if (datos(); as d) {
    <div class="inicio__tarjeta">
      <h2>Aciertos y fallos</h2>

      @if (hayDatos()) {
        <div class="inicio__cifras">
          <div>
            <strong class="inicio__cifra inicio__cifra--acierto">{{ d.aciertosTotales }}</strong>
            <span class="texto-secundario">Aciertos</span>
          </div>
          <div>
            <strong class="inicio__cifra inicio__cifra--fallo">{{ d.fallosTotales }}</strong>
            <span class="texto-secundario">Fallos</span>
          </div>
          <div>
            <strong class="inicio__cifra">{{ d.enBlancoTotales }}</strong>
            <span class="texto-secundario">En blanco</span>
          </div>
        </div>

        <div class="inicio__barra" aria-hidden="true">
          <span
            class="inicio__tramo inicio__tramo--acierto"
            [style.width.%]="porcentajes().aciertos"
          ></span>
          <span
            class="inicio__tramo inicio__tramo--fallo"
            [style.width.%]="porcentajes().fallos"
          ></span>
          <span
            class="inicio__tramo inicio__tramo--blanco"
            [style.width.%]="porcentajes().enBlanco"
          ></span>
        </div>

        <p class="texto-secundario">
          Nota media {{ d.notaMedia }} · mejor nota {{ d.mejorNota }} · {{ d.totalRealizaciones }}
          realizaciones
        </p>
      } @else {
        <p class="texto-secundario">Todavía no has terminado ningún test.</p>
        <a class="btn btn--primario" routerLink="/app/tests">Ir al catálogo</a>
      }
    </div>
  }

  <div class="inicio__accesos">
    <h2>Accesos rápidos</h2>
    <div class="inicio__botones">
      @for (acceso of accesos; track acceso.enlace) {
        <a class="btn btn--secundario" [routerLink]="acceso.enlace">{{ acceso.texto }}</a>
      }
    </div>
  </div>
</section>
```

> Si no hay realizaciones finalizadas, la tarjeta cambia a «Todavía no has terminado ningún test» con el botón «Ir al catálogo». Los accesos rápidos salen siempre.

### F3c · `inicio.scss`

```scss
.inicio {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);

  &__cabecera {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: var(--space-4);
  }

  &__filtro {
    width: 200px;
  }

  &__tarjeta,
  &__accesos {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-3);
    padding: var(--space-4);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
  }

  &__cifras {
    display: flex;
    gap: var(--space-6);
  }

  &__cifra {
    display: block;
    font: var(--font-h1);

    &--acierto {
      color: var(--color-success);
    }

    &--fallo {
      color: var(--color-danger);
    }
  }

  // Barra horizontal dividida en tres tramos (aciertos, fallos, en blanco)
  &__barra {
    display: flex;
    width: 100%;
    height: 12px;
    overflow: hidden;
    background: var(--color-border);
    border-radius: var(--radius-full);
  }

  &__tramo {
    height: 100%;

    &--acierto {
      background: var(--color-success);
    }

    &--fallo {
      background: var(--color-danger);
    }

    &--blanco {
      background: #c4c4c4;
    }
  }

  &__botones {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
  }
}
```

### F3d · Enganchar la ruta

**Fichero:** `src/app/app.routes.ts`. Busca la línea:

```ts
      { path: 'inicio', loadComponent: pendiente, data: { pantalla: 'U1 · Inicio' } },
```

y **sustitúyela** por:

```ts
      {
        path: 'inicio',
        loadComponent: () => import('./pages/user/inicio/inicio').then((m) => m.Inicio),
        data: { pantalla: 'U1 · Inicio' },
      },
```

> Cambia solo estas dos rutas (`inicio` y `estadisticas`) y deja el resto. En `develop` hay líneas de otras HU sin formatear: **no ejecutes Prettier sobre `app.routes.ts` entero**.

**Probar** en <http://localhost:4200/app/inicio> (como `user`):

| Qué compruebas | Debe verse |
|---|---|
| Tarjeta «Aciertos y fallos» | **31** (verde), **5** (rojo), **4** (en blanco) |
| Barra | Tres tramos: verde ≈ 77,5 %, rojo ≈ 12,5 %, gris ≈ 10 % |
| Texto inferior | «Nota media 6.97 · mejor nota 9 · 10 realizaciones» |
| Filtro → **20** | **41 / 14 / 9** y «Nota media 5.76 · mejor nota 9 · 16 realizaciones» |
| Accesos rápidos | 4 botones: Catálogo de tests, Mis realizaciones, Estadísticas, Mis favoritos (los que apuntan a pantallas sin hacer muestran *Pendiente*) |
| Cerrar sesión y entrar con `lucia` | Su resumen es distinto (tiene 2 realizaciones finalizadas) |

**Commit:**

```bash
git add src/app/pages/user/inicio src/app/app.routes.ts
git commit -m "HU-08 front: pantalla U1 Inicio con resumen y accesos rápidos"
```

## 2.7 · Paso F4 · Comprobaciones finales del frontend

```bash
npm test -- --watch=false            # todo en verde
npm run build                        # igual que el CI
npx prettier --check src/app/core/services/estadisticas*.ts src/app/pages/user/inicio src/app/pages/user/mis-estadisticas
```

- Si `npm run build` falla con `Inlining of fonts failed ... fonts.googleapis.com`, es solo falta de internet en tu máquina. Para comprobar el código: `npx ng build --configuration development`.
- Chart.js pesa unos 228 kB, pero solo en el *chunk* de U8 (se descarga al entrar en Estadísticas), así que el tamaño inicial de la app no cambia y no salta ningún límite del build.

```bash
git status                       # working tree clean
git diff origin/develop --stat   # package.json, package-lock.json, app.routes.ts, el servicio (+spec) y las 2 carpetas de pages
```

## 2.8 · Paso F5 · Ajustar las pantallas al Figma (U1 y U8)

Este es el paso que convierte la primera versión en **«tal cual el Figma»**. Yo no puedo abrir el Figma, así que necesito que me pases las pantallas como imagen.

**Cómo exportarlas** (2 minutos):

1. Abre el Figma y selecciona el *frame* de **U1 · Inicio**.
2. En el panel derecho, sección **Export** → formato **PNG**, escala **2x** → *Export*. Repite con **U8 · Estadísticas**.
3. Si el diseño tiene variantes (estado vacío, diálogos, filtro desplegado), expórtalas también.
4. Si no puedes exportar: una captura de pantalla de cada frame sirve, o, en *Dev Mode*, los valores de colores, tamaños y espacios.
5. **Súbelas a esta conversación** y dime «ajusta U1 y U8 a estas imágenes»: modifico el HTML y el SCSS, vuelvo a compilar y probar, y te devuelvo esta guía con los ficheros definitivos.

**Qué se compara**, y dónde vive cada cosa en el código:

| Aspecto del Figma | Dónde se cambia |
|---|---|
| Orden y disposición de los bloques (tarjetas, gráficas, filtro, accesos) | `*.html` y el `display`/`grid` del `*.scss` |
| Textos exactos (títulos, etiquetas, botones, mensajes vacíos) | `*.html` |
| Colores, bordes, radios, sombras, espaciados | `*.scss` con las variables de `src/styles/_tokens.scss` (`--color-*`, `--space-*`, `--radius-*`) |
| Colores de las gráficas | Las constantes `COLOR_*` al inicio de `mis-estadisticas.ts` |
| Tipo de gráfica, ejes, leyenda, tooltips | `opciones*` de `mis-estadisticas.ts` |
| Iconos | Librería `@lucide/angular` (ya instalada en HU-01) |
| Qué datos muestra cada tarjeta | `inicio.ts` y `mis-estadisticas.ts` (los datos ya vienen todos del back) |

Cuando tengas el ajuste hecho, **añade la captura de tu pantalla al lado de la del Figma en la PR** (lo pide el checklist de la plantilla).

## 2.9 · Subir y abrir la Pull Request del frontend

Haz esto **después** de que la PR del backend esté abierta (el front depende de ella):

```bash
git push -u origin feature/HU-08-estadisticas
```

En GitHub (repo `opify-frontend`): **Base `develop`** · Compare `feature/HU-08-estadisticas`. Pega `PR_HU-08_estadisticas_front.md`, sustituye `Closes #<n>` por la issue de HU-08 de este repo y sube tu log de la IA (`ia/molinahejav26-ops/HU-08_front_2026-12-17.md`). **Tú no mergeas.**

**Si GitHub avisa de conflictos:**

```bash
git fetch origin
git merge origin/develop
```

- En `package.json`: quédate con **las dos** listas de dependencias. Después, para recomponer el lock: `git checkout origin/develop -- package-lock.json` y `npm install`.
- En `app.routes.ts`: conserva los dos lados (lo suyo y tus 2 `loadComponent`).
- Después de resolver: `git add <fichero>`, `git commit`, `git push`.

## 2.10 · Problemas frecuentes (frontend)

| Síntoma | Causa probable y solución |
|---|---|
| Te manda a `/login` al abrir `/app/inicio` | No has iniciado sesión o el token caducó (8 h): entra con `user` / `user1234` |
| Con `admin` no ves las pantallas | Es correcto: `/app/...` es solo para USER |
| Aviso rojo al entrar | El back no está arrancado, o no es tu rama (no existe `/estadisticas/mias`). Mira la terminal del back |
| Error `CORS` en la consola del navegador | El front debe correr en `http://localhost:4200` (el back lo permite). Si usas otro puerto, vuelve a `npm start` |
| Las gráficas no se ven / altura 0 | Falta la altura de `.estadisticas__lienzo` en el `.scss`, o el `<canvas baseChart>` está fuera de ese contenedor |
| `"line" is not a registered controller` (o similar) en la consola | Falta `providers: [provideCharts(withDefaultRegisterables())]` en el componente |
| `Can't bind to 'data' since it isn't a known property of 'canvas'` | Falta `BaseChartDirective` en el `imports` del componente |
| `npm install ng2-charts` da error de versiones | Estás en una rama antigua (falta `@angular/cdk`): `git pull origin develop` y `npm ci` |
| La ruta sigue mostrando «Pendiente» | No cambiaste el `loadComponent` de **esa** ruta, o `ng serve` no recargó: párala y `npm start` |
| El filtro cambia pero la pantalla no se actualiza | Revisa que `cambiarUltimas` hace `this.ultimas.set(valor)` y vuelve a llamar a `cargar()` |
| Todo a 0 / «Todavía no has terminado ningún test» | El usuario con el que has entrado no tiene realizaciones finalizadas (`user` sí; si es otro usuario, haz un test primero) |
