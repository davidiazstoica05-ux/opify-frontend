# Guía paso a paso · HU-08 (v2, según el Figma) · Panel de inicio y Estadísticas

Segunda versión de la guía de HU-08, **rehecha a partir de las capturas del Figma** de **U1 · Inicio** y **U8 · Estadísticas**. Mismo método que antes: pasos pequeños, cada uno con su **prueba** y su **commit**, y dos apartados independientes:

- **[Apartado 1 · Backend](#apartado-1--backend-opify-backend)**: el endpoint `GET /estadisticas/mias`, ampliado.
- **[Apartado 2 · Frontend](#apartado-2--frontend-opify-frontend)**: las pantallas U1 y U8, con el aspecto del Figma.

Haz primero el Backend: el Frontend lo necesita para ver datos.

> **Qué he verificado y qué no**
> - **Front:** compila (desarrollo y producción), **79 tests en verde** (7 son de esta HU) y pasa Prettier. Además he **renderizado U1 y U8 en un test temporal** con respuestas simuladas, y los textos y cifras salen como en el Figma («Hola, …», «64 % de aciertos», «Tendencia ▲ +3,9», «24:13», «+2,3 vs. mes anterior», «41 · 64 %»…). **No lo he visto en un navegador real**, así que los detalles visuales finos (espacios, tamaños, sombras, el trazo exacto de las gráficas) hay que compararlos con el Figma al probarlo.
> - **Back:** no puedo arrancar Spring aquí (sin acceso a Maven Central). He comprobado la **sintaxis** con un compilador real y **ejecutado el método de cálculo tal cual** (`calcular`) con los datos del seed, en todos los modos (`dias`, `ultimas`, `etiquetaId`, usuario sin datos): de ahí salen las tablas «Debe salir». Lo que no he podido ejecutar es el arranque de Spring ni la consulta contra H2 (por eso es una consulta derivada sencilla; si un nombre estuviera mal, el log de arranque lo diría).

---

## 0 · Qué pide el Figma y de dónde sale cada dato

Con las capturas se ve que el Figma necesita **más datos** de los que devolvía la primera versión de la API (que solo traía las notas por etiqueta y los totales). Este es el mapa completo:

### U1 · Inicio

| Elemento del Figma | De dónde sale |
|---|---|
| «Hola, Lucía» | Nombre del usuario conectado (`AuthService`) |
| Botón «Hacer un test» | Enlace a `/app/tests` |
| Tarjeta **Tests realizados** + «+6 este mes» | `totalRealizaciones + realizacionesEnCurso` (últimos 30 días) · `realizacionesEsteMes` ← **campo nuevo** |
| Tarjeta **Nota media** («sobre 10») | `notaMedia` |
| Tarjeta **Mejor nota** + nombre del test | `mejorNota` · `mejorNotaTest` ← **campo nuevo** |
| Tarjeta **Aciertos y fallos** (68 %, barra, leyenda, «412 preguntas») | `aciertosTotales`, `fallosTotales`, `enBlancoTotales` (el % y la barra se calculan en el front) |
| **Evolución de tu nota** + pestañas «Últimas 10 / 20 / 50» | `evolucion` de `?ultimas=N` |
| «Media del periodo · Mejor · Peor · Tendencia» | Se calculan en el front con esa misma lista |
| **Sigue practicando** (test, etiqueta, «15 preg.», «Empezar») | `testsPendientes` ← **campo nuevo** |
| **Últimas realizaciones** (test, fecha, duración, nota, ojo) | `GET /realizaciones/mias?size=3` (ya existe; la duración sale de `fechaFin − fechaInicio`) |

### U8 · Estadísticas

| Elemento del Figma | De dónde sale |
|---|---|
| Desplegable **Periodo: Últimos 30 días** | Parámetro `dias` ← **parámetro nuevo** |
| Desplegable **Etiqueta: Todas** | Parámetro `etiquetaId` ← **parámetro nuevo**; la lista viene de `GET /etiquetas` |
| Tarjeta **Tests realizados** («18 finalizados · 6 en curso») | `totalRealizaciones` + `realizacionesEnCurso` ← **campo nuevo** |
| Tarjeta **Nota media** («+1,2 vs. mes anterior») | `notaMedia` · `notaMediaAnterior` ← **campo nuevo** |
| Tarjeta **% de aciertos** («sobre 412 preguntas») | Se calcula en el front |
| Tarjeta **Tiempo medio por test** | `tiempoMedioMinutos` ← **campo nuevo** |
| **Evolución de la nota** (con fechas) | `evolucion` |
| **Resultado global** (donut + leyenda «280 · 68 %») | `aciertosTotales`, `fallosTotales`, `enBlancoTotales` |
| **% de aciertos por etiqueta** (barras con el % encima) | `porEtiqueta[].porcentajeAciertos` ← **campo nuevo** (antes solo había la nota media) |
| **Tests a reforzar** (test, intentos, media) | `testsAReforzar` ← **campo nuevo** |

**Consecuencia:** hay que **ampliar `EstadisticasResponse`** (backend + interfaz del frontend + `API.md`, en el mismo PR, como pide la regla 6 del proyecto) y **avisar al grupo** de que ese DTO ha cambiado. Es seguro hacerlo: es un endpoint nuevo que nadie más usa todavía.

### Suposiciones que he tenido que hacer (el Figma no las aclara)

| Tema | Lo que he implementado | Dónde se cambia si el equipo prefiere otra cosa |
|---|---|---|
| Opciones del desplegable «Periodo» | 7, 30, 90 y 365 días (el Figma solo enseña «30 días») | `DIAS_PERMITIDOS` en el service y `OPCIONES_DIAS` en el front |
| «+6 este mes» (U1) | Realizaciones **empezadas en el mes natural actual** | `realizacionesEsteMes` en el service |
| «Tests realizados» | Finalizadas **más** en curso (como el «18 + 6 = 24» del Figma) | `totalTests` en `inicio.ts` y `mis-estadisticas.ts` |
| «Tendencia ▲ +1,2» | Media de la **mitad más nueva** de la gráfica menos la de la mitad más antigua | `cifrasGrafica` en `inicio.ts` |
| «Sigue practicando» | Tests publicados con **última nota < 5** o **sin hacer**; primero los ya intentados. Muestra la **primera etiqueta** (en orden alfabético) | `pendientes()` en el service; el badge en `inicio.html` |
| «Tests a reforzar» | Los 3 tests con **menor nota media** en el periodo; la media en rojo si es < 5 | `testsAReforzar` en el service |
| Colores de las barras | Verde ≥ 70 %, naranja 50-69 %, rojo < 50 % (lo que se ve en el Figma) | `colorBarra()` en `mis-estadisticas.ts` |
| «% de aciertos» | Aciertos ÷ (aciertos + fallos + en blanco) | `pctAciertos` |
| «vs. mes anterior» | Con 30 días dice «mes anterior»; con otros periodos, «periodo anterior» (compara con el tramo de igual duración inmediatamente anterior) | `comparativa` en `mis-estadisticas.ts` |
| Valor por defecto de la API | Sin parámetros: `dias=30` (antes era `ultimas=10`) | `DIAS_POR_DEFECTO` |

---

## 1 · Estado de Git (comprobado el 18/12/2026)

`develop` ya incluye en los dos repos HU-01, HU-02 (login JWT), HU-03, HU-04, HU-06, HU-07 y HU-10. He comprobado que **mis cambios de HU-08 se aplican limpios sobre el `develop` actual**. HU-08 no depende de ninguna rama pendiente.

Lo que cambia para probar (por el login real):

- Todos los endpoints exigen token (salvo `/auth/login` y `/auth/register`): sin token da **401**; con `admin` el endpoint de estadísticas da **403** (es solo para USER).
- En el front hay que **iniciar sesión** (`user` / `user1234`).

**Usuarios de prueba** (README del back): `admin` / `admin1234` (ADMIN), `user` / `user1234` (USER, es **Pablo Opositor**: sale «Hola, Pablo»), `lucia` / `lucia1234` (USER).

> **Si ya hiciste la guía anterior de HU-08:** sigue en tu rama `feature/HU-08-estadisticas` y **reemplaza** lo que indica cada paso («REEMPLAZAR» = borra el contenido del fichero y pega el nuevo entero). Si empiezas de cero, crea los ficheros («NUEVO»).

---

## 2 · Resumen: qué vas a editar

**Backend** (`opify-backend`):

| Fichero | Acción |
|---|---|
| `config/DataSeed.java` | **REEMPLAZAR** el bloque «HU-08» (3 realizaciones más del mes anterior) y mantener el método auxiliar |
| `dto/estadisticas/EstadisticasResponse.java` | **REEMPLAZAR** entero (campos nuevos) |
| `repository/EstadisticasRepository.java` | **NUEVO / REEMPLAZAR** entero |
| `service/EstadisticasService.java` | **NUEVO / REEMPLAZAR** entero |
| `controller/EstadisticasController.java` | **NUEVO / REEMPLAZAR** entero (parámetros `dias` y `etiquetaId`) |
| `docs/API.md` | **EDITAR** (apartado de estadísticas) |

**Frontend** (`opify-frontend`):

| Fichero | Acción |
|---|---|
| `package.json` y `package-lock.json` | `npm install ng2-charts chart.js` (si no lo hiciste ya) |
| `core/models/estadisticas.ts` | **REEMPLAZAR** (interfaces nuevas; es el contrato) |
| `core/services/estadisticas.ts` y `.spec.ts` | **NUEVO / REEMPLAZAR** |
| `core/formato.ts` y `formato.spec.ts` | **NUEVOS** (números con coma, duraciones) |
| `shared/tarjeta-dato/` (3 ficheros) | **NUEVA carpeta** (las tarjetas de datos de U1 y U8) |
| `shared/grafica-evolucion/` (3 ficheros) | **NUEVA carpeta** (la gráfica de línea de U1 y U8) |
| `pages/user/inicio/` (3 ficheros) | **REEMPLAZAR** (U1 según el Figma) |
| `pages/user/mis-estadisticas/` (3 ficheros) | **REEMPLAZAR** (U8 según el Figma) |
| `app.routes.ts` | Solo 2 `loadComponent` (los mismos que en la guía anterior) |

**No tocas:** `RealizacionRepository`, `SecurityConfig`, `GlobalExceptionHandler`, `UsuarioActual`, ni los servicios/páginas de otras HU.

---

# Apartado 1 · Backend (`opify-backend`)

## 1.1 · Git: la rama

```bash
cd opify-backend
git fetch origin
git switch develop
git pull origin develop
git switch -c feature/HU-08-estadisticas        # si NO tienes la rama
# Si ya la tienes de la guía anterior:
#   git switch feature/HU-08-estadisticas
#   git merge origin/develop
git branch --show-current                        # feature/HU-08-estadisticas
```

## 1.2 · Paso B1 · Datos de prueba (DataSeed)

**Para qué:** para que las pantallas se parezcan al Figma, `user` necesita historial largo (17 realizaciones finalizadas suyas) y algunas del **mes anterior** para que salga el «+X vs. mes anterior».

**Fichero:** `src/main/java/com/salesianostriana/dam/opify/config/DataSeed.java`

**B1a · el bloque de datos.** Si **ya tienes** un bloque que empieza por `// ---------- HU-08 (Javi)` (de la guía anterior), **bórralo entero** (hasta la línea en blanco anterior a `// ---------- Favoritos ----------`) y pega en su lugar este. Si no lo tienes, pégalo **justo antes** de la línea `// ---------- Favoritos ----------`:

```java
        // ---------- HU-08 (Javi): historial largo de "user" para probar las estadísticas ----------
        // 14 realizaciones finalizadas alternando t1 y t2, de hace 28 a hace 2 días, con la nota subiendo,
        // y 3 más de hace 38 a 58 días (el "mes anterior" para el «+X vs. mes anterior» de U8).
        // Sin respuestas guardadas: sirven para las gráficas, no para la corrección (U5).
        realizacionFinalizada(user, t1, 58, 3.0, 1, 2, 1);
        realizacionFinalizada(user, t2, 48, 3.5, 1, 2, 1);
        realizacionFinalizada(user, t1, 38, 4.0, 2, 1, 1);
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

**B1b · el método auxiliar.** Si ya lo pegaste en la guía anterior, **no hay que tocarlo** (es el mismo). Si no, pégalo **justo antes** de este comentario (el del método `pregunta(...)`):

```java
    /** Recibe pares (texto, esCorrecta) para no escribir 4 builders por pregunta. */
```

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

No hacen falta imports nuevos.

**Probar:** `./mvnw spring-boot:run` (Windows: `.\mvnw.cmd spring-boot:run`). En el log, **22 realizaciones**:

```
DataSeed: 3 usuarios, ... 22 realizaciones, 2 favoritos
```

(o en la consola H2, `http://localhost:8080/h2-console`, JDBC `jdbc:h2:mem:opify`, usuario `sa`: `SELECT COUNT(*) FROM realizacion;` → 22). Para la app con `Ctrl + C`.

**Commit:**

```bash
git add src/main/java/com/salesianostriana/dam/opify/config/DataSeed.java
git commit -m "HU-08: datos de prueba para las estadísticas"
```

## 1.3 · Paso B2 · El DTO `EstadisticasResponse` (contrato)

**Para qué:** ampliar la respuesta con los datos que pide el Figma. Es un cambio de **contrato**: avisa al grupo y, en el mismo PR, se actualiza `API.md` (Paso B6) y la interfaz del front (Paso F1).

**Fichero (REEMPLAZAR entero):** `src/main/java/com/salesianostriana/dam/opify/dto/estadisticas/EstadisticasResponse.java`

```java
package com.salesianostriana.dam.opify.dto.estadisticas;

import com.salesianostriana.dam.opify.dto.test.TestResumenResponse;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Datos del panel de inicio (U1) y de la pantalla de estadísticas (U8).
 *
 * "Ventana" = las realizaciones que se tienen en cuenta: las de los últimos N días (dias=30) o
 * las N últimas finalizadas (ultimas=10). Todo se calcula sobre la ventana, salvo
 * realizacionesEsteMes y testsPendientes, que no dependen de ella.
 */
public record EstadisticasResponse(
        /** Realizaciones FINALIZADAS de la ventana. */
        long totalRealizaciones,
        /** Realizaciones EN_CURSO de la ventana (con ultimas siempre es 0). */
        long realizacionesEnCurso,
        /** Realizaciones empezadas en el mes natural actual (de cualquier estado). */
        long realizacionesEsteMes,
        double notaMedia,
        /** Nota media del periodo anterior de la misma duración. null con ultimas o si no hay datos. */
        Double notaMediaAnterior,
        double mejorNota,
        /** Nombre del test de la mejor nota. null si no hay realizaciones. */
        String mejorNotaTest,
        long aciertosTotales,
        long fallosTotales,
        long enBlancoTotales,
        /** Duración media de las realizaciones finalizadas, en minutos (1 decimal). */
        double tiempoMedioMinutos,
        List<PuntoEvolucion> evolucion,
        List<EstadisticaEtiqueta> porEtiqueta,
        /** Los 3 tests con la nota media más baja de la ventana. */
        List<TestAReforzar> testsAReforzar,
        /** Hasta 3 tests publicados sin aprobar (última nota menor que 5) o sin hacer. */
        List<TestResumenResponse> testsPendientes
) {
    /** Un punto de la gráfica de línea: nota de cada realización en el tiempo. */
    public record PuntoEvolucion(LocalDateTime fecha, double nota, String testNombre) {}

    /** Una barra de la gráfica por etiqueta: % de preguntas acertadas en los tests con esa etiqueta. */
    public record EstadisticaEtiqueta(String etiqueta, long realizaciones, double notaMedia, double porcentajeAciertos) {}

    /** Una fila de «Tests a reforzar». */
    public record TestAReforzar(Long testId, String testNombre, long intentos, double notaMedia) {}
}
```

> Es un `record` de Java: cada línea es un campo del JSON. `Double notaMediaAnterior` y `String mejorNotaTest` pueden ser `null`. `TestResumenResponse` es el mismo DTO que usa el catálogo, así que «Sigue practicando» tiene ya nombre, número de preguntas y etiquetas con color.

**Commit:**

```bash
git add src/main/java/com/salesianostriana/dam/opify/dto/estadisticas/EstadisticasResponse.java
git commit -m "HU-08: ampliar EstadisticasResponse con los datos de U1 y U8"
```

> Hasta que pegues el service del Paso B4 el proyecto **no compilará** (el service antiguo construye el DTO con menos campos). Es normal: haz B2, B3 y B4 seguidos y compila al final de B4.

## 1.4 · Paso B3 · Repositorio

**Fichero (NUEVO o REEMPLAZAR entero):** `src/main/java/com/salesianostriana/dam/opify/repository/EstadisticasRepository.java`

```java
package com.salesianostriana.dam.opify.repository;

import com.salesianostriana.dam.opify.model.Realizacion;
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
     * Todas las realizaciones de un usuario, de cualquier estado. El grafo trae el test de cada
     * una en la misma consulta; las respuestas no se cargan (son perezosas y aquí no hacen falta).
     * El filtrado por fechas, estado y etiqueta se hace en el service, porque un usuario tiene
     * como mucho unos cientos de realizaciones.
     */
    @EntityGraph("Realizacion.resumen")
    List<Realizacion> findByUsuarioId(Long usuarioId);
}
```

> Una consulta derivada: `findBy` + `UsuarioId`. Trae **todas** las realizaciones del usuario (con su test) y el service filtra por fecha, estado y etiqueta. Es razonable porque un usuario tiene como mucho unos cientos; si algún día fuera un problema, se pasaría a consultas con filtros en base de datos sin cambiar el contrato.

**Commit:**

```bash
git add src/main/java/com/salesianostriana/dam/opify/repository/EstadisticasRepository.java
git commit -m "HU-08: EstadisticasRepository"
```

## 1.5 · Paso B4 · Service

**Fichero (NUEVO o REEMPLAZAR entero):** `src/main/java/com/salesianostriana/dam/opify/service/EstadisticasService.java`

```java
package com.salesianostriana.dam.opify.service;

import com.salesianostriana.dam.opify.dto.estadisticas.EstadisticasResponse;
import com.salesianostriana.dam.opify.dto.estadisticas.EstadisticasResponse.EstadisticaEtiqueta;
import com.salesianostriana.dam.opify.dto.estadisticas.EstadisticasResponse.PuntoEvolucion;
import com.salesianostriana.dam.opify.dto.estadisticas.EstadisticasResponse.TestAReforzar;
import com.salesianostriana.dam.opify.dto.test.TestResumenResponse;
import com.salesianostriana.dam.opify.error.PeticionIncorrectaException;
import com.salesianostriana.dam.opify.model.EstadoRealizacion;
import com.salesianostriana.dam.opify.model.Etiqueta;
import com.salesianostriana.dam.opify.model.Realizacion;
import com.salesianostriana.dam.opify.model.Test;
import com.salesianostriana.dam.opify.model.Usuario;
import com.salesianostriana.dam.opify.repository.EstadisticasRepository;
import com.salesianostriana.dam.opify.repository.TestRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.DoubleSummaryStatistics;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;

/**
 * HU-08: estadísticas del usuario actual para el panel de inicio (U1) y la pantalla U8.
 *
 * Todo el cálculo está en {@link #calcular}, un método que no toca la base de datos (recibe las
 * realizaciones ya cargadas): así se entiende de un vistazo y se puede probar solo.
 */
@Service
@RequiredArgsConstructor
public class EstadisticasService {

    /** Valores que ofrece el filtro «Últimas 10 / 20 / 50» de U1. */
    private static final Set<Integer> ULTIMAS_PERMITIDAS = Set.of(10, 20, 50);
    /** Valores que ofrece el desplegable «Periodo» (días). */
    private static final Set<Integer> DIAS_PERMITIDOS = Set.of(7, 30, 90, 365);
    private static final int DIAS_POR_DEFECTO = 30;
    /** A partir de esta nota (sobre 10) un test cuenta como aprobado. */
    private static final double NOTA_APROBADO = 5.0;
    /** Cuántos tests salen en «Tests a reforzar» y en «Sigue practicando». */
    private static final int MAX_TESTS = 3;

    private final EstadisticasRepository estadisticasRepository;
    private final TestRepository testRepository;
    private final UsuarioActual usuarioActual;

    /**
     * @param ultimas    las N últimas realizaciones finalizadas (10, 20 o 50), o null
     * @param dias       los últimos N días (7, 30, 90 o 365), o null. Sin ultimas ni dias, 30
     * @param etiquetaId solo realizaciones de tests con esa etiqueta, o null para todas
     * @throws PeticionIncorrectaException (400) si los valores no son los permitidos o se pasan ultimas y dias a la vez
     */
    @Transactional(readOnly = true)
    public EstadisticasResponse findMias(Integer ultimas, Integer dias, Long etiquetaId) {
        validar(ultimas, dias);
        Usuario yo = usuarioActual.get();

        List<Realizacion> todas = estadisticasRepository.findByUsuarioId(yo.getId());
        List<Test> publicados = testRepository.findAll().stream().filter(Test::isPublicado).toList();
        return calcular(todas, publicados, ultimas, dias, etiquetaId, LocalDateTime.now());
    }

    private static void validar(Integer ultimas, Integer dias) {
        if (ultimas != null && dias != null) {
            throw new PeticionIncorrectaException("Usa ultimas o dias, no los dos a la vez");
        }
        if (ultimas != null && !ULTIMAS_PERMITIDAS.contains(ultimas)) {
            throw new PeticionIncorrectaException("El parámetro ultimas debe ser 10, 20 o 50");
        }
        if (dias != null && !DIAS_PERMITIDOS.contains(dias)) {
            throw new PeticionIncorrectaException("El parámetro dias debe ser 7, 30, 90 o 365");
        }
    }

    // ---------------------------------------------------------------------------------------
    // Cálculo (sin base de datos)
    // ---------------------------------------------------------------------------------------

    /**
     * @param todas      todas las realizaciones del usuario, de cualquier estado y fecha
     * @param publicados todos los tests publicados (para «Sigue practicando»)
     * @param ahora      el momento de la petición (se pasa de fuera para poder probarlo)
     */
    private static EstadisticasResponse calcular(List<Realizacion> todas, List<Test> publicados,
                                                 Integer ultimas, Integer dias, Long etiquetaId,
                                                 LocalDateTime ahora) {
        // 1. Solo las de la etiqueta pedida (si hay), de la más antigua a la más nueva
        List<Realizacion> propias = todas.stream()
                .filter(r -> etiquetaId == null || tieneEtiqueta(r.getTest(), etiquetaId))
                .sorted(Comparator.comparing(Realizacion::getFechaInicio))
                .toList();

        // 2. La ventana: las N últimas finalizadas o las de los últimos N días
        List<Realizacion> ventana;
        Double notaMediaAnterior = null;
        if (ultimas != null) {
            List<Realizacion> finalizadas = propias.stream().filter(EstadisticasService::estaFinalizada).toList();
            ventana = finalizadas.subList(Math.max(0, finalizadas.size() - ultimas), finalizadas.size());
        } else {
            int dd = dias != null ? dias : DIAS_POR_DEFECTO;
            LocalDateTime desde = ahora.minusDays(dd);
            LocalDateTime desdeAnterior = desde.minusDays(dd);
            ventana = propias.stream().filter(r -> !r.getFechaInicio().isBefore(desde)).toList();

            // El periodo anterior (de la misma duración) sirve para el «+1,2 vs. mes anterior»
            DoubleSummaryStatistics anteriores = propias.stream()
                    .filter(EstadisticasService::estaFinalizada)
                    .filter(r -> !r.getFechaInicio().isBefore(desdeAnterior) && r.getFechaInicio().isBefore(desde))
                    .mapToDouble(Realizacion::getNota)
                    .summaryStatistics();
            if (anteriores.getCount() > 0) {
                notaMediaAnterior = redondear(anteriores.getAverage());
            }
        }

        long enCurso = ventana.stream().filter(r -> r.getEstado() == EstadoRealizacion.EN_CURSO).count();
        LocalDateTime inicioDeMes = ahora.toLocalDate().withDayOfMonth(1).atStartOfDay();
        long esteMes = propias.stream().filter(r -> !r.getFechaInicio().isBefore(inicioDeMes)).count();

        // 3. Todo lo demás solo cuenta las finalizadas de la ventana
        DoubleSummaryStatistics notas = new DoubleSummaryStatistics();
        DoubleSummaryStatistics minutos = new DoubleSummaryStatistics();
        long aciertos = 0;
        long fallos = 0;
        long enBlanco = 0;
        double mejorNota = 0;
        String mejorNotaTest = null;
        List<PuntoEvolucion> evolucion = new ArrayList<>();
        Map<String, Acumulado> porEtiqueta = new TreeMap<>();        // alfabético
        Map<Long, Acumulado> porTest = new LinkedHashMap<>();

        for (Realizacion r : ventana) {
            if (!estaFinalizada(r)) {
                continue;
            }
            notas.accept(r.getNota());
            aciertos += r.getAciertos();
            fallos += r.getFallos();
            enBlanco += r.getEnBlanco();
            if (r.getFechaFin() != null) {
                minutos.accept(Duration.between(r.getFechaInicio(), r.getFechaFin()).toSeconds() / 60.0);
            }
            if (mejorNotaTest == null || r.getNota() > mejorNota) {
                mejorNota = r.getNota();
                mejorNotaTest = r.getTest().getNombre();
            }
            evolucion.add(new PuntoEvolucion(r.getFechaInicio(), r.getNota(), r.getTest().getNombre()));

            porTest.computeIfAbsent(r.getTest().getId(), id -> new Acumulado(r.getTest().getNombre())).sumar(r);
            // Cada realización cuenta una vez en cada etiqueta de su test
            for (Etiqueta etiqueta : r.getTest().getEtiquetas()) {
                porEtiqueta.computeIfAbsent(etiqueta.getNombre(), Acumulado::new).sumar(r);
            }
        }

        List<EstadisticaEtiqueta> barras = new ArrayList<>();
        porEtiqueta.forEach((nombre, a) -> barras.add(new EstadisticaEtiqueta(
                nombre, a.notas.getCount(), redondear(a.notas.getAverage()), a.porcentajeAciertos())));

        List<TestAReforzar> aReforzar = new ArrayList<>();
        porTest.forEach((testId, a) -> aReforzar.add(new TestAReforzar(
                testId, a.nombre, a.notas.getCount(), redondear(a.notas.getAverage()))));
        aReforzar.sort(Comparator.comparingDouble(TestAReforzar::notaMedia).thenComparing(TestAReforzar::testNombre));

        // Sin realizaciones finalizadas, DoubleSummaryStatistics daría máximos de -Infinity: se devuelve 0
        boolean hayDatos = notas.getCount() > 0;
        return new EstadisticasResponse(
                notas.getCount(),
                enCurso,
                esteMes,
                hayDatos ? redondear(notas.getAverage()) : 0,
                notaMediaAnterior,
                hayDatos ? mejorNota : 0,
                mejorNotaTest,
                aciertos,
                fallos,
                enBlanco,
                minutos.getCount() > 0 ? Math.round(minutos.getAverage() * 10.0) / 10.0 : 0,
                evolucion,
                barras,
                aReforzar.stream().limit(MAX_TESTS).toList(),
                pendientes(todas, publicados));
    }

    /**
     * «Sigue practicando»: tests publicados cuya última realización finalizada sacó menos de 5, o
     * que nunca se han hecho. Primero los que ya se intentaron (los de peor nota antes).
     */
    private static List<TestResumenResponse> pendientes(List<Realizacion> todas, List<Test> publicados) {
        // Nota de la última vez que se hizo cada test (las más nuevas pisan a las más antiguas)
        Map<Long, Double> ultimaNota = new HashMap<>();
        todas.stream()
                .filter(EstadisticasService::estaFinalizada)
                .sorted(Comparator.comparing(Realizacion::getFechaInicio))
                .forEach(r -> ultimaNota.put(r.getTest().getId(), r.getNota()));

        return publicados.stream()
                .filter(t -> !ultimaNota.containsKey(t.getId()) || ultimaNota.get(t.getId()) < NOTA_APROBADO)
                .sorted(Comparator.comparing((Test t) -> !ultimaNota.containsKey(t.getId()))
                        .thenComparing(t -> ultimaNota.getOrDefault(t.getId(), 0.0))
                        .thenComparing(Test::getNombre))
                .limit(MAX_TESTS)
                .map(TestResumenResponse::of)
                .toList();
    }

    private static boolean estaFinalizada(Realizacion r) {
        return r.getEstado() == EstadoRealizacion.FINALIZADA;
    }

    private static boolean tieneEtiqueta(Test test, Long etiquetaId) {
        return test.getEtiquetas().stream().anyMatch(e -> e.getId().equals(etiquetaId));
    }

    /** Dos decimales, para que el JSON no devuelva cosas como 6.716999999. */
    private static double redondear(double valor) {
        return Math.round(valor * 100.0) / 100.0;
    }

    /** Va sumando las notas y las preguntas de un grupo de realizaciones (una etiqueta o un test). */
    private static class Acumulado {
        final String nombre;
        final DoubleSummaryStatistics notas = new DoubleSummaryStatistics();
        long aciertos;
        long preguntas;

        Acumulado(String nombre) {
            this.nombre = nombre;
        }

        void sumar(Realizacion r) {
            notas.accept(r.getNota());
            aciertos += r.getAciertos();
            preguntas += r.getAciertos() + r.getFallos() + r.getEnBlanco();
        }

        /** % de preguntas acertadas sobre las contestadas o dejadas en blanco. */
        double porcentajeAciertos() {
            return preguntas == 0 ? 0 : redondear(aciertos * 100.0 / preguntas);
        }
    }
}
```

> **Cosas a fijarte:**
> - `findMias` solo **carga datos** (realizaciones del usuario y tests publicados) y llama a `calcular`, que **no toca la base de datos**: recibe todo ya cargado. Por eso se puede entender y depurar de un vistazo.
> - **La ventana:** con `ultimas` se cogen las N últimas **finalizadas**; con `dias` (o sin nada → 30) las empezadas en los últimos N días. El **periodo anterior** es el tramo de la misma duración justo antes, y solo se usa para `notaMediaAnterior`.
> - `validar` devuelve **400** si se pasan `ultimas` y `dias` a la vez o valores no permitidos (reutiliza `PeticionIncorrectaException`).
> - Sin realizaciones finalizadas, `DoubleSummaryStatistics.getMax()` daría `-Infinity`: se controla con `hayDatos` y sale 0.
> - `pendientes()` («Sigue practicando») no depende de la ventana ni del filtro de etiqueta.
> - `Test` es la **entidad** del proyecto (no el `@Test` de JUnit).
> - `@Transactional(readOnly = true)`: el proyecto tiene `open-in-view=false`, así que las etiquetas y las preguntas de cada test (carga perezosa, en bloques de 20 por `@BatchSize`) solo se pueden leer dentro de una transacción.

**Commit:**

```bash
git add src/main/java/com/salesianostriana/dam/opify/service/EstadisticasService.java
git commit -m "HU-08: EstadisticasService (ventana por dias o ultimas, etiqueta, tests a reforzar y pendientes)"
```

## 1.6 · Paso B5 · Controller

**Fichero (NUEVO o REEMPLAZAR entero):** `src/main/java/com/salesianostriana/dam/opify/controller/EstadisticasController.java`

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
 * HU-08: estadísticas del usuario actual (panel de inicio U1 y pantalla U8).
 */
@RestController
@RequiredArgsConstructor
public class EstadisticasController {

    private final EstadisticasService estadisticasService;

    /**
     * GET /estadisticas/mias
     *
     * Ventana de datos (se elige una; sin ninguna, dias=30):
     *   ?dias=30      los últimos 7, 30, 90 o 365 días
     *   ?ultimas=10   las 10, 20 o 50 últimas realizaciones finalizadas
     * Filtro opcional: ?etiquetaId=3 (solo tests con esa etiqueta).
     */
    @PreAuthorize("hasRole('USER')")
    @GetMapping("/estadisticas/mias")
    public EstadisticasResponse findMias(
            @RequestParam(required = false) Integer ultimas,
            @RequestParam(required = false) Integer dias,
            @RequestParam(required = false) Long etiquetaId) {
        return estadisticasService.findMias(ultimas, dias, etiquetaId);
    }
}
```

**Compilar:** `./mvnw -q compile` (aquí ya debe compilar todo).

### Probar (hace falta iniciar sesión)

Arranca la app (`./mvnw spring-boot:run`) y, en **otra terminal**, haz login como `user`:

```bash
curl -s -X POST http://localhost:8080/auth/login -H "Content-Type: application/json" -d '{"username":"user","password":"user1234"}'
```

Copia el valor de `"token"` y guárdalo:

```bash
# Git Bash / Linux / Mac
TOKEN=eyJ...pega_aqui_el_token...
```

```powershell
# PowerShell (y usa curl.exe en lugar de curl)
$TOKEN="eyJ...pega_aqui_el_token..."
```

```bash
curl -i -H "Authorization: Bearer $TOKEN" http://localhost:8080/estadisticas/mias
```

**Respuesta esperada** sin parámetros (= `dias=30`, todas las etiquetas):

| Campo | Debe salir |
|---|---|
| Primera línea | `HTTP/1.1 200` |
| `totalRealizaciones` / `realizacionesEnCurso` | `16` / `1` |
| `realizacionesEsteMes` | `11` (el 17 y 18/12; **cambia con los días**: cuenta las empezadas en el mes actual) |
| `notaMedia` / `notaMediaAnterior` | `5.76` / `3.5` |
| `mejorNota` / `mejorNotaTest` | `9.0` / `"Estatuto de Autonomía de Andalucía"` |
| `aciertosTotales` / `fallosTotales` / `enBlancoTotales` | `41` / `14` / `9` |
| `tiempoMedioMinutos` | `7.9` |
| `evolucion` (campo `nota`, en orden) | `2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 7.5, 9.0, 4.17` (16 puntos; la de ayer, 4.17, es la última) |
| `porEtiqueta` | `Constitución` (8 · nota 5.33 · aciertos 62.5 %), `Estatuto de Andalucía` (8 · 6.19 · 65.63 %), `Fácil` (8 · 5.33 · 62.5 %), `Medio` (8 · 6.19 · 65.63 %) |
| `testsAReforzar` | 2 filas: `Constitución Española · básico` (8 intentos, 5.33) y `Estatuto de Autonomía de Andalucía` (8 intentos, 6.19) |
| `testsPendientes` | 1 test: `Constitución Española · básico` (su última nota fue 4.17 < 5), con 4 preguntas y sus etiquetas |

Más pruebas (todas con `-H "Authorization: Bearer $TOKEN"`):

| Prueba | URL | Debe salir |
|---|---|---|
| Última semana | `.../estadisticas/mias?dias=7` | `totalRealizaciones: 5`, `realizacionesEnCurso: 1`, `notaMedia: 7.43`, `notaMediaAnterior: 6.75`, `evolucion`: `8.0, 8.5, 7.5, 9.0, 4.17`, `tiempoMedioMinutos: 7.6`, aciertos/fallos/en blanco `16/2/2` |
| Últimas 10 | `.../estadisticas/mias?ultimas=10` | `totalRealizaciones: 10`, `realizacionesEnCurso: 0`, `notaMedia: 6.97`, `notaMediaAnterior: null`, aciertos/fallos/en blanco `31/5/4`, `evolucion`: `5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 7.5, 9.0, 4.17` |
| Últimas 20 | `.../estadisticas/mias?ultimas=20` | `totalRealizaciones: 19`, `notaMedia: 5.4`, aciertos/fallos/en blanco `45/19/12` (solo hay 19 finalizadas) |
| Filtro de etiqueta | `.../estadisticas/mias?dias=30&etiquetaId=<id de «Medio»>` | `totalRealizaciones: 8`, `notaMedia: 6.19`, `porEtiqueta` solo con `Estatuto de Andalucía` y `Medio`, `testsAReforzar` con 1 fila (el id sale de `GET /etiquetas`) |
| Valor no permitido | `...?ultimas=7` o `...?dias=15` | `HTTP/1.1 400` con `detail` explicando los valores válidos |
| Los dos a la vez | `...?ultimas=10&dias=30` | `HTTP/1.1 400` («Usa ultimas o dias, no los dos a la vez») |
| Sin token | `curl -i http://localhost:8080/estadisticas/mias` | `HTTP/1.1 401` |
| Con el token de `admin` | login con `admin` / `admin1234` y repite | `HTTP/1.1 403` |
| Usuario sin datos | login con `lucia` y repite | Respuesta válida con sus 2 realizaciones: sin errores |

> Los números son los de un arranque recién hecho con el seed de `develop` más tu bloque. Si has hecho tests desde la app, habrá realizaciones nuevas: reinicia el back para volver a los datos de partida (H2 es en memoria).

**Commit:**

```bash
git add src/main/java/com/salesianostriana/dam/opify/controller/EstadisticasController.java
git commit -m "HU-08: GET /estadisticas/mias con dias, ultimas y etiquetaId"
```

## 1.7 · Paso B6 · Contrato `docs/API.md`

**B6a.** En la tabla de **Estadísticas y panel**, deja la fila de `/estadisticas/mias` así:

```
| ✅ | GET | `/estadisticas/mias?dias=30` | USER | – | `EstadisticasResponse` | U1, U8 |
```

**B6b.** Debajo de esa tabla, donde está el apartado «Detalles de las estadísticas (HU-08)» (si ya lo tenías de la guía anterior, **sustitúyelo entero**; si no, añádelo antes de `## Usuarios (gestión ADMIN)`), pon:

```markdown
**Detalles de las estadísticas (HU-08)**

- **Ventana de datos** (se elige una; sin ninguna se usa `dias=30`): `?dias=7|30|90|365` (últimos N días) o `?ultimas=10|20|50` (las N últimas realizaciones **finalizadas**). Otro valor, o pasar las dos, da **400**.
- `etiquetaId` (opcional): solo tests con esa etiqueta.
- Campos de `EstadisticasResponse`:
  - `totalRealizaciones`: finalizadas de la ventana. `realizacionesEnCurso`: en curso de la ventana (con `ultimas` es 0). «Tests realizados» = suma de las dos.
  - `realizacionesEsteMes`: empezadas en el mes natural actual (de cualquier estado; no depende de la ventana).
  - `notaMedia`, `mejorNota` y `mejorNotaTest` (nombre del test de la mejor nota; `null` si no hay datos).
  - `notaMediaAnterior`: nota media del periodo anterior de la misma duración, para el «+1,2 vs. mes anterior». `null` con `ultimas` o si no hay datos.
  - `aciertosTotales`, `fallosTotales`, `enBlancoTotales` y `tiempoMedioMinutos` (duración media de las finalizadas, 1 decimal).
  - `evolucion`: de la **más antigua a la más nueva** (lista para pintarla de izquierda a derecha).
  - `porEtiqueta`: en orden alfabético; cada realización cuenta una vez en cada etiqueta de su test. `porcentajeAciertos` = % de preguntas acertadas.
  - `testsAReforzar`: los 3 tests con la nota media más baja de la ventana (`intentos` = veces que se hizo).
  - `testsPendientes`: hasta 3 tests publicados cuya última nota es menor que 5 o que nunca se han hecho (primero los ya intentados). No depende de la ventana.
- Sin realizaciones finalizadas devuelve todo a 0 y las listas vacías (no da error). Las notas medias vienen redondeadas a 2 decimales.
```

**Commit:**

```bash
git add docs/API.md
git commit -m "HU-08: actualizar docs/API.md con el contrato ampliado"
```

## 1.8 · Comprobaciones finales y Pull Request del backend

```bash
git status                       # working tree clean
git diff origin/develop --stat   # solo: API.md, DataSeed.java, EstadisticasResponse.java y los 3 ficheros de estadísticas
./mvnw -B verify                 # lo mismo que el CI → BUILD SUCCESS
git push -u origin feature/HU-08-estadisticas
```

En GitHub (repo `opify-backend`): **Base `develop`** · Compare `feature/HU-08-estadisticas`. Pega `PR_HU-08_estadisticas_back.md`, sustituye `Closes #<n>` y sube tu log de la IA (`ia/molinahejav26-ops/HU-08_2026-12-18.md`). **Avisa al grupo de que `EstadisticasResponse` ha cambiado** (regla 6). **Tú no mergeas.**

Si GitHub avisa de conflictos: `git fetch origin` y `git merge origin/develop`; en `DataSeed.java` y `API.md` conserva **los dos lados**; después `git add`, `git commit` y `git push`.

## 1.9 · Problemas frecuentes (backend)

| Síntoma | Causa probable y solución |
|---|---|
| El log del seed dice **5 realizaciones** en vez de 22 | El bloque del B1a está **después** del `log.info`, o miras una ejecución antigua (para todas las instancias y rearranca) |
| No compila: «constructor EstadisticasResponse cannot be applied» | Te falta pegar el service nuevo (B4) o el DTO nuevo (B2): deben ir los dos |
| `No property 'xxx' found for type 'Realizacion'` al arrancar | El método del repositorio debe llamarse `findByUsuarioId` |
| `cannot find symbol` | Falta un `import`; en IntelliJ `Alt+Enter` sobre el nombre en rojo |
| `401` en todas las llamadas | Falta `Authorization: Bearer ...` o el token caducó (8 h): vuelve a hacer login |
| `403` con `user` | Has copiado el token de `admin` |
| `400` sin esperarlo | `dias` debe ser 7, 30, 90 o 365; `ultimas`, 10, 20 o 50; y no los dos a la vez |
| `realizacionesEsteMes` no coincide | Depende del día en que pruebes: cuenta las empezadas desde el día 1 del mes |

---

# Apartado 2 · Frontend (`opify-frontend`)

## 2.1 · Git: la rama

```bash
cd opify-frontend
git fetch origin
git switch develop
git pull origin develop
git switch -c feature/HU-08-estadisticas        # si NO tienes la rama
# Si ya la tienes de la guía anterior:
#   git switch feature/HU-08-estadisticas
#   git merge origin/develop
git branch --show-current
npm ci
```

Si todavía no instalaste las gráficas (guía anterior, Paso F0): `npm install ng2-charts chart.js` y `git add package.json package-lock.json` + `git commit -m "HU-08 front: añadir ng2-charts y chart.js"`. `ng2-charts` 11 es la versión compatible con Angular 22; deben aparecer en `dependencies` de `package.json` `"chart.js": "^4.6.3"` y `"ng2-charts": "^11.0.0"`.

## 2.2 · Paso F1 · Modelo (el contrato en el front)

**Fichero (REEMPLAZAR entero):** `src/app/core/models/estadisticas.ts`

```ts
import { TestResumenResponse } from './test';

/** Un punto de la gráfica de evolución (U1 y U8). */
export interface PuntoEvolucion {
  fecha: string;
  nota: number;
  testNombre: string;
}

/** Una barra de la gráfica «% de aciertos por etiqueta» (U8). */
export interface EstadisticaEtiqueta {
  etiqueta: string;
  realizaciones: number;
  notaMedia: number;
  /** % de preguntas acertadas en los tests con esa etiqueta (0-100). */
  porcentajeAciertos: number;
}

/** Una fila de «Tests a reforzar» (U8). */
export interface TestAReforzar {
  testId: number;
  testNombre: string;
  intentos: number;
  notaMedia: number;
}

/**
 * Estadísticas del usuario (U1, U8).
 * «Ventana» = las realizaciones que se tienen en cuenta: las de los últimos N días o las N últimas.
 */
export interface EstadisticasResponse {
  /** Realizaciones finalizadas de la ventana. */
  totalRealizaciones: number;
  /** Realizaciones en curso de la ventana. «Tests realizados» = finalizadas + en curso. */
  realizacionesEnCurso: number;
  /** Empezadas en el mes natural actual (no depende de la ventana). */
  realizacionesEsteMes: number;
  notaMedia: number;
  /** Nota media del periodo anterior de la misma duración; null si no hay datos. */
  notaMediaAnterior: number | null;
  mejorNota: number;
  /** Test de la mejor nota; null si no hay realizaciones. */
  mejorNotaTest: string | null;
  aciertosTotales: number;
  fallosTotales: number;
  enBlancoTotales: number;
  /** Duración media de las finalizadas, en minutos. */
  tiempoMedioMinutos: number;
  evolucion: PuntoEvolucion[];
  porEtiqueta: EstadisticaEtiqueta[];
  testsAReforzar: TestAReforzar[];
  /** Hasta 3 tests sin aprobar o sin hacer (no depende de la ventana). */
  testsPendientes: TestResumenResponse[];
}

/** Contadores del panel de administración (A1). */
export interface AdminResumenResponse {
  totalUsuarios: number;
  totalTests: number;
  testsPublicados: number;
  totalPreguntas: number;
  totalRealizaciones: number;
}
```

> Es la **interfaz del DTO ampliado** del backend: tiene que coincidir campo a campo (Paso B2). `AdminResumenResponse` (el último bloque) es de otra HU: déjalo tal cual está.

**Commit:**

```bash
git add src/app/core/models/estadisticas.ts
git commit -m "HU-08 front: ampliar la interfaz EstadisticasResponse"
```

## 2.3 · Paso F2 · Servicio `Estadisticas`

**Fichero (NUEVO o REEMPLAZAR entero):** `src/app/core/services/estadisticas.ts`

```ts
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { EstadisticasResponse, PageResponse, RealizacionResumenResponse } from '../models';

/** Los únicos valores que admite el back en ?ultimas= (las pestañas «Últimas 10 / 20 / 50» de U1). */
export const OPCIONES_ULTIMAS = [10, 20, 50] as const;
/** Los únicos valores que admite el back en ?dias= (el desplegable «Periodo» de U8). */
export const OPCIONES_DIAS = [7, 30, 90, 365] as const;

/** Qué realizaciones se tienen en cuenta. Se pasa `ultimas` o `dias`, no los dos. */
export interface FiltroEstadisticas {
  /** Las N últimas realizaciones finalizadas. */
  ultimas?: number;
  /** Los últimos N días (si no se pasa nada, el back usa 30). */
  dias?: number;
  /** Solo tests con esta etiqueta. null = todas. */
  etiquetaId?: number | null;
}

/** Llamadas a la API de estadísticas (HU-08: U1 y U8). */
@Injectable({ providedIn: 'root' })
export class Estadisticas {
  private readonly http = inject(HttpClient);

  /** Estadísticas del usuario actual. Solo se mandan los filtros que tienen valor. */
  mias(filtro: FiltroEstadisticas = {}): Observable<EstadisticasResponse> {
    let params = new HttpParams();
    if (filtro.ultimas !== undefined) {
      params = params.set('ultimas', filtro.ultimas);
    }
    if (filtro.dias !== undefined) {
      params = params.set('dias', filtro.dias);
    }
    if (filtro.etiquetaId !== undefined && filtro.etiquetaId !== null) {
      params = params.set('etiquetaId', filtro.etiquetaId);
    }
    return this.http.get<EstadisticasResponse>(`${environment.apiUrl}/estadisticas/mias`, {
      params,
    });
  }

  /** U1 «Últimas realizaciones»: las N más recientes (de cualquier estado), de la más nueva a la más antigua. */
  ultimasRealizaciones(cantidad: number): Observable<RealizacionResumenResponse[]> {
    const params = new HttpParams().set('page', 0).set('size', cantidad);
    return this.http
      .get<PageResponse<RealizacionResumenResponse>>(`${environment.apiUrl}/realizaciones/mias`, {
        params,
      })
      .pipe(map((pagina) => pagina.content));
  }
}
```

> `mias(filtro)` acepta `{ dias }`, `{ ultimas }` y `{ etiquetaId }`; **solo manda los parámetros con valor** (si mandase `etiquetaId=null` daría error). `ultimasRealizaciones(3)` reutiliza `GET /realizaciones/mias` para la tabla de U1. El token JWT lo añade solo el interceptor de HU-02.

**Fichero (NUEVO o REEMPLAZAR entero):** `src/app/core/services/estadisticas.spec.ts`

```ts
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { Estadisticas } from './estadisticas';

describe('Estadisticas', () => {
  let service: Estadisticas;
  let http: HttpTestingController;
  const urlEstadisticas = `${environment.apiUrl}/estadisticas/mias`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Estadisticas);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('mias manda dias y etiquetaId cuando se piden', () => {
    service.mias({ dias: 30, etiquetaId: 3 }).subscribe();

    const req = http.expectOne((r) => r.url === urlEstadisticas);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('dias')).toBe('30');
    expect(req.request.params.get('etiquetaId')).toBe('3');
    expect(req.request.params.has('ultimas')).toBe(false);
    req.flush({});
  });

  it('mias manda ultimas y no manda los filtros vacíos', () => {
    service.mias({ ultimas: 20, etiquetaId: null }).subscribe();

    const req = http.expectOne((r) => r.url === urlEstadisticas);
    expect(req.request.params.get('ultimas')).toBe('20');
    expect(req.request.params.has('dias')).toBe(false);
    expect(req.request.params.has('etiquetaId')).toBe(false);
    req.flush({});
  });

  it('ultimasRealizaciones pide la primera página con ese tamaño y devuelve solo el contenido', () => {
    let filas: unknown;
    service.ultimasRealizaciones(3).subscribe((r) => (filas = r));

    const req = http.expectOne((r) => r.url === `${environment.apiUrl}/realizaciones/mias`);
    expect(req.request.params.get('page')).toBe('0');
    expect(req.request.params.get('size')).toBe('3');
    req.flush({ content: [{ id: 1 }] });

    expect(filas).toEqual([{ id: 1 }]);
  });
});
```

**Probar:** `npm test -- --watch=false` → todo en verde y `estadisticas.spec.ts (3 tests)`.

**Commit:**

```bash
git add src/app/core/services/estadisticas.ts src/app/core/services/estadisticas.spec.ts
git commit -m "HU-08 front: servicio Estadisticas con dias, ultimas y etiquetaId"
```

## 2.4 · Paso F3 · Formato de números y duraciones

**Para qué:** el Figma escribe «7,4» (coma decimal), «+1,2» y «24:13». Estas funciones lo hacen en un único sitio.

**Fichero nuevo:** `src/app/core/formato.ts`

```ts
// Funciones para escribir números y duraciones como en el Figma (con coma decimal).

const UN_DECIMAL = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** 7.4 → "7,4" · 9 → "9,0" */
export function formatearNota(valor: number): string {
  return UN_DECIMAL.format(valor);
}

/** Con signo: 1.2 → "+1,2" · -0.5 → "-0,5" · 0 → "0,0" */
export function formatearDiferencia(valor: number): string {
  const texto = UN_DECIMAL.format(Math.abs(valor));
  if (valor > 0) {
    return `+${texto}`;
  }
  return valor < 0 ? `-${texto}` : texto;
}

/** Porcentaje entero de `parte` sobre `total` (0 si no hay total). */
export function porcentaje(parte: number, total: number): number {
  return total === 0 ? 0 : Math.round((parte * 100) / total);
}

/** Duración entre dos fechas ISO como "24:13" (minutos:segundos). "—" si todavía no ha terminado. */
export function formatearDuracion(inicio: string, fin: string | null): string {
  if (fin === null) {
    return '—';
  }
  const segundos = Math.max(0, Math.round((Date.parse(fin) - Date.parse(inicio)) / 1000));
  const dosCifras = (n: number) => String(n).padStart(2, '0');
  return `${dosCifras(Math.floor(segundos / 60))}:${dosCifras(segundos % 60)}`;
}
```

**Fichero nuevo (test):** `src/app/core/formato.spec.ts`

```ts
import { formatearDiferencia, formatearDuracion, formatearNota, porcentaje } from './formato';

describe('formato', () => {
  it('formatearNota usa coma y un decimal', () => {
    expect(formatearNota(7.4)).toBe('7,4');
    expect(formatearNota(9)).toBe('9,0');
  });

  it('formatearDiferencia pone el signo', () => {
    expect(formatearDiferencia(1.2)).toBe('+1,2');
    expect(formatearDiferencia(-0.5)).toBe('-0,5');
    expect(formatearDiferencia(0)).toBe('0,0');
  });

  it('porcentaje redondea y no divide entre 0', () => {
    expect(porcentaje(280, 412)).toBe(68);
    expect(porcentaje(0, 0)).toBe(0);
  });

  it('formatearDuracion da minutos:segundos', () => {
    expect(formatearDuracion('2026-12-12T18:40:00', '2026-12-12T19:04:13')).toBe('24:13');
    expect(formatearDuracion('2026-12-12T18:40:00', null)).toBe('—');
  });
});
```

**Probar:** `npm test -- --watch=false` → `formato.spec.ts (4 tests)` en verde.

**Commit:**

```bash
git add src/app/core/formato.ts src/app/core/formato.spec.ts
git commit -m "HU-08 front: funciones de formato (notas, diferencias, duración)"
```

## 2.5 · Paso F4 · Componentes compartidos nuevos

Las dos pantallas usan las mismas **tarjetas de datos** y la misma **gráfica de línea**. Se crean una vez como componentes nuevos en `shared/` (son ficheros nuevos: no tocas nada de HU-01).

### F4a · `shared/tarjeta-dato/` (3 ficheros nuevos)

`tarjeta-dato.ts`

```ts
import { Component, input } from '@angular/core';
import {
  LucideAward,
  LucideCheck,
  LucideClock,
  LucideFileText,
  LucideTarget,
} from '@lucide/angular';

export type IconoTarjeta = 'documento' | 'objetivo' | 'premio' | 'acierto' | 'reloj';
export type TonoTarjeta = 'verde' | 'turquesa' | 'naranja';

/**
 * Tarjeta con un dato grande (Figma: tarjetas de U1 y U8).
 *
 * Uso:
 *   <app-tarjeta-dato titulo="Nota media" valor="7,4" detalle="sobre 10" icono="objetivo" tono="turquesa" />
 */
@Component({
  selector: 'app-tarjeta-dato',
  imports: [LucideAward, LucideCheck, LucideClock, LucideFileText, LucideTarget],
  templateUrl: './tarjeta-dato.html',
  styleUrl: './tarjeta-dato.scss',
})
export class TarjetaDato {
  readonly titulo = input.required<string>();
  readonly valor = input.required<string>();
  readonly detalle = input('');
  readonly icono = input<IconoTarjeta>('documento');
  readonly tono = input<TonoTarjeta>('verde');
}
```

`tarjeta-dato.html`

```html
<article class="tarjeta-dato">
  <header class="tarjeta-dato__cabecera">
    <span class="texto-secundario">{{ titulo() }}</span>
    <span [class]="'tarjeta-dato__icono tarjeta-dato__icono--' + tono()">
      @switch (icono()) {
        @case ('documento') {
          <svg lucideFileText [size]="16"></svg>
        }
        @case ('objetivo') {
          <svg lucideTarget [size]="16"></svg>
        }
        @case ('premio') {
          <svg lucideAward [size]="16"></svg>
        }
        @case ('acierto') {
          <svg lucideCheck [size]="16"></svg>
        }
        @case ('reloj') {
          <svg lucideClock [size]="16"></svg>
        }
      }
    </span>
  </header>
  <strong class="tarjeta-dato__valor">{{ valor() }}</strong>
  <span class="texto-secundario">{{ detalle() }}</span>
</article>
```

`tarjeta-dato.scss`

```scss
.tarjeta-dato {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  height: 100%;
  padding: var(--space-4);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);

  &__cabecera {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-2);
  }

  &__valor {
    font: var(--font-h1);
  }

  // Cuadradito de color con el icono
  &__icono {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: var(--radius-sm);

    &--verde {
      background: var(--color-success-soft);
      color: var(--color-success);
    }

    &--turquesa {
      background: var(--color-info-soft);
      color: var(--color-info);
    }

    &--naranja {
      background: var(--color-warning-soft);
      color: var(--color-warning);
    }
  }
}
```

> Uso: `<app-tarjeta-dato titulo="Nota media" valor="7,4" detalle="sobre 10" icono="objetivo" tono="turquesa" />`. Los iconos son de `@lucide/angular`, como en el resto del proyecto (`<svg lucideTarget>`).

### F4b · `shared/grafica-evolucion/` (3 ficheros nuevos)

`grafica-evolucion.ts`

```ts
import { formatDate } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { ChartConfiguration, ChartData } from 'chart.js';
import { BaseChartDirective, provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { formatearNota } from '../../core/formato';
import { PuntoEvolucion } from '../../core/models';

// Mismo verde que --color-primary (Chart.js pinta en un canvas y no entiende var(--color-...))
const VERDE = '#007932';

/**
 * Gráfica de línea con la nota de cada realización (Figma: «Evolución de tu nota» en U1 y U8).
 * Alto: lo marca el contenedor con la variable CSS --alto-grafica (por defecto 220px).
 *
 * Uso:
 *   <app-grafica-evolucion [puntos]="datos.evolucion" [mostrarFechas]="true" />
 */
@Component({
  selector: 'app-grafica-evolucion',
  imports: [BaseChartDirective],
  // Registra los tipos de gráfica de Chart.js (línea, barras, donut)
  providers: [provideCharts(withDefaultRegisterables())],
  templateUrl: './grafica-evolucion.html',
  styleUrl: './grafica-evolucion.scss',
})
export class GraficaEvolucion {
  /** De la más antigua a la más nueva. */
  readonly puntos = input.required<PuntoEvolucion[]>();
  /** true: se escribe la fecha (dd/MM) debajo de cada punto, como en U8. */
  readonly mostrarFechas = input(false);

  readonly datos = computed<ChartData<'line'>>(() => ({
    labels: this.puntos().map((p) => formatDate(p.fecha, 'dd/MM', 'en-US')),
    datasets: [
      {
        label: 'Nota',
        data: this.puntos().map((p) => p.nota),
        borderColor: VERDE,
        backgroundColor: 'rgba(0, 121, 50, 0.1)', // el relleno suave bajo la línea
        fill: true,
        tension: 0.25,
        pointBackgroundColor: '#ffffff', // puntos huecos
        pointBorderColor: VERDE,
        pointBorderWidth: 2,
        pointRadius: 3.5,
        pointHoverRadius: 5,
      },
    ],
  }));

  readonly opciones = computed<ChartConfiguration<'line'>['options']>(() => ({
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      x: {
        display: this.mostrarFechas(),
        grid: { display: false },
        border: { display: false },
        ticks: { maxTicksLimit: 10 },
      },
      // Las notas van de 0 a 10; no se escriben los números del eje, solo las líneas de guía
      y: {
        min: 0,
        max: 10,
        ticks: { display: false },
        grid: { color: '#e8e8e8' },
        border: { display: false },
      },
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (punto) => `Nota ${formatearNota(punto.parsed.y ?? 0)}`,
          afterLabel: (punto) => this.puntos()[punto.dataIndex]?.testNombre ?? '',
        },
      },
    },
  }));
}
```

`grafica-evolucion.html`

```html
<canvas baseChart type="line" [data]="datos()" [options]="opciones()"></canvas>
```

`grafica-evolucion.scss`

```scss
// Chart.js se adapta al tamaño de su contenedor: necesita una altura fija
:host {
  display: block;
  position: relative;
  height: var(--alto-grafica, 220px);
}
```

> **Cosas a fijarte:**
> - Dibuja la línea verde con el **relleno suave** debajo y los **puntos huecos**, como en el Figma. En U1 se ven solo las líneas de guía; en U8 (`[mostrarFechas]="true"`) además las fechas `dd/MM` debajo.
> - `providers: [provideCharts(withDefaultRegisterables())]` registra los tipos de gráfica de Chart.js. Los colores van en `#...` porque Chart.js pinta en un canvas y no entiende `var(--color-...)`.
> - El alto lo marca el contenedor con la variable CSS `--alto-grafica` (U1 usa 170px y U8 260px).

**Probar que compila:** `npx ng build --configuration development`.

**Commit:**

```bash
git add src/app/shared/tarjeta-dato src/app/shared/grafica-evolucion
git commit -m "HU-08 front: componentes compartidos tarjeta-dato y grafica-evolucion"
```

## 2.6 · Paso F5 · Pantalla U8 «Estadísticas»

Carpeta `src/app/pages/user/mis-estadisticas/` (si existe de la guía anterior, **reemplaza los tres ficheros**).

### F5a · `mis-estadisticas.ts`

```ts
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ChartConfiguration, ChartData, Plugin } from 'chart.js';
import { BaseChartDirective, provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { formatearDiferencia, formatearNota, porcentaje } from '../../../core/formato';
import { EstadisticasResponse, EtiquetaResponse } from '../../../core/models';
import { Estadisticas, OPCIONES_DIAS } from '../../../core/services/estadisticas';
import { Tests } from '../../../core/services/tests';
import { GraficaEvolucion } from '../../../shared/grafica-evolucion/grafica-evolucion';
import { TarjetaDato } from '../../../shared/tarjeta-dato/tarjeta-dato';

// Mismos colores que los tokens de src/styles/_tokens.scss (Chart.js necesita el valor, no la variable)
const COLOR_ACIERTO = '#368f3f';
const COLOR_FALLO = '#d92d20';
const COLOR_EN_BLANCO = '#b54708';

/** Barras: verde a partir del 70 %, rojo por debajo del 50 % y naranja entre medias (como en el Figma). */
function colorBarra(porcentajeAciertos: number): string {
  if (porcentajeAciertos >= 70) {
    return COLOR_ACIERTO;
  }
  return porcentajeAciertos < 50 ? COLOR_FALLO : COLOR_EN_BLANCO;
}

/** Plugin de Chart.js: escribe el «86%» encima de cada barra. */
const porcentajeSobreBarra: Plugin<'bar'> = {
  id: 'porcentajeSobreBarra',
  afterDatasetsDraw(grafica) {
    const { ctx } = grafica;
    ctx.save();
    ctx.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#2e2925';
    ctx.textAlign = 'center';
    grafica.getDatasetMeta(0).data.forEach((barra, i) => {
      ctx.fillText(
        `${Math.round(Number(grafica.data.datasets[0].data[i]))}%`,
        barra.x,
        barra.y - 8,
      );
    });
    ctx.restore();
  },
};

/** U8: estadísticas con filtros de periodo y etiqueta, 4 tarjetas, 3 gráficas y «Tests a reforzar». */
@Component({
  selector: 'app-mis-estadisticas',
  imports: [BaseChartDirective, TarjetaDato, GraficaEvolucion],
  // Registra los tipos de gráfica de Chart.js (barras y donut se dibujan en esta pantalla)
  providers: [provideCharts(withDefaultRegisterables())],
  templateUrl: './mis-estadisticas.html',
  styleUrl: './mis-estadisticas.scss',
})
export class MisEstadisticas implements OnInit {
  private readonly estadisticas = inject(Estadisticas);
  private readonly tests = inject(Tests);
  private readonly avisos = inject(Avisos);

  // Para usarlas en la plantilla
  protected readonly nota = formatearNota;
  protected readonly opcionesDias = OPCIONES_DIAS;
  protected readonly plugins = [porcentajeSobreBarra];

  /** Periodo elegido, en días (desplegable «Periodo»). */
  readonly dias = signal<number>(30);
  /** Etiqueta elegida (desplegable «Etiqueta»). null = todas. */
  readonly etiquetaId = signal<number | null>(null);
  readonly etiquetas = signal<EtiquetaResponse[]>([]);
  /** Lo que devuelve el back. null hasta que llega la primera respuesta. */
  readonly datos = signal<EstadisticasResponse | null>(null);

  readonly hayDatos = computed(() => {
    const d = this.datos();
    return d !== null && d.totalRealizaciones + d.realizacionesEnCurso > 0;
  });
  readonly totalTests = computed(
    () => (this.datos()?.totalRealizaciones ?? 0) + (this.datos()?.realizacionesEnCurso ?? 0),
  );
  readonly totalPreguntas = computed(() => {
    const d = this.datos();
    return d ? d.aciertosTotales + d.fallosTotales + d.enBlancoTotales : 0;
  });
  readonly pctAciertos = computed(() =>
    porcentaje(this.datos()?.aciertosTotales ?? 0, this.totalPreguntas()),
  );

  /** «+1,2 vs. mes anterior» (el periodo anterior tiene la misma duración que el elegido). */
  readonly comparativa = computed(() => {
    const d = this.datos();
    if (d === null || d.notaMediaAnterior === null) {
      return 'Sin datos del periodo anterior';
    }
    const periodo = this.dias() === 30 ? 'mes anterior' : 'periodo anterior';
    return `${formatearDiferencia(d.notaMedia - d.notaMediaAnterior)} vs. ${periodo}`;
  });

  readonly tiempoMedio = computed(() => {
    const minutos = this.datos()?.tiempoMedioMinutos ?? 0;
    return minutos > 0 ? `${Math.round(minutos)} min` : '—';
  });

  /** Filas de la leyenda del donut: nombre, cantidad y % sobre el total de preguntas. */
  readonly leyenda = computed(() => {
    const d = this.datos();
    const total = this.totalPreguntas();
    return [
      { nombre: 'Aciertos', cantidad: d?.aciertosTotales ?? 0, color: COLOR_ACIERTO },
      { nombre: 'Fallos', cantidad: d?.fallosTotales ?? 0, color: COLOR_FALLO },
      { nombre: 'En blanco', cantidad: d?.enBlancoTotales ?? 0, color: COLOR_EN_BLANCO },
    ].map((fila) => ({ ...fila, porcentaje: porcentaje(fila.cantidad, total) }));
  });

  readonly donut = computed<ChartData<'doughnut'>>(() => ({
    labels: this.leyenda().map((f) => f.nombre),
    datasets: [
      {
        data: this.leyenda().map((f) => f.cantidad),
        backgroundColor: this.leyenda().map((f) => f.color),
        borderWidth: 0,
      },
    ],
  }));

  readonly barras = computed<ChartData<'bar'>>(() => {
    const etiquetas = this.datos()?.porEtiqueta ?? [];
    return {
      labels: etiquetas.map((e) => e.etiqueta),
      datasets: [
        {
          label: '% de aciertos',
          data: etiquetas.map((e) => e.porcentajeAciertos),
          backgroundColor: etiquetas.map((e) => colorBarra(e.porcentajeAciertos)),
          borderRadius: 6,
          barPercentage: 0.5,
        },
      ],
    };
  });

  readonly opcionesDonut: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '68%',
    plugins: { legend: { display: false } },
  };

  readonly opcionesBarras: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    layout: { padding: { top: 24 } }, // hueco para el «86%» de la barra más alta
    scales: {
      x: { grid: { display: false }, border: { display: false } },
      y: { min: 0, max: 100, display: false },
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (barra) => `${Math.round(barra.parsed.y ?? 0)}% de aciertos`,
          afterLabel: (barra) =>
            `${this.datos()?.porEtiqueta[barra.dataIndex]?.realizaciones ?? 0} realizaciones`,
        },
      },
    },
  };

  ngOnInit(): void {
    this.tests.etiquetas().subscribe({
      next: (lista) => this.etiquetas.set(lista),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
    this.cargar();
  }

  cambiarDias(valor: number): void {
    this.dias.set(valor);
    this.cargar();
  }

  /** El desplegable manda el id como texto; «Todas» manda ''. */
  cambiarEtiqueta(valor: string): void {
    this.etiquetaId.set(valor === '' ? null : Number(valor));
    this.cargar();
  }

  protected textoPeriodo(dias: number): string {
    return dias === 365 ? 'Último año' : `Últimos ${dias} días`;
  }

  private cargar(): void {
    this.estadisticas.mias({ dias: this.dias(), etiquetaId: this.etiquetaId() }).subscribe({
      next: (respuesta) => this.datos.set(respuesta),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }
}
```

> **Cosas a fijarte:**
> - Los dos desplegables vuelven a pedir los datos al cambiar (`cambiarDias`, `cambiarEtiqueta`). La lista de etiquetas sale de `Tests.etiquetas()` (`GET /etiquetas`, ya existente).
> - `porcentajeSobreBarra` es un pequeño **plugin de Chart.js** que escribe el «86%» encima de cada barra (Chart.js no lo trae de serie y así no hace falta otra librería).
> - `colorBarra()` decide el color de cada barra: verde ≥ 70 %, rojo < 50 %, naranja entre medias.
> - Las gráficas y la leyenda son `computed` de la *signal* `datos`: se redibujan solas (la app no usa zone.js).

### F5b · `mis-estadisticas.html`

```html
<section class="estadisticas">
  <header class="estadisticas__cabecera">
    <div>
      <h1>Estadísticas</h1>
      <p class="texto-secundario">Analiza tu evolución y detecta qué temas reforzar</p>
    </div>

    <div class="estadisticas__filtros">
      <div class="campo">
        <select #periodo aria-label="Periodo" (change)="cambiarDias(+periodo.value)">
          @for (n of opcionesDias; track n) {
            <option [value]="n" [selected]="n === dias()">Periodo: {{ textoPeriodo(n) }}</option>
          }
        </select>
      </div>
      <div class="campo">
        <select #etiqueta aria-label="Etiqueta" (change)="cambiarEtiqueta(etiqueta.value)">
          <option value="">Etiqueta: Todas</option>
          @for (e of etiquetas(); track e.id) {
            <option [value]="e.id" [selected]="e.id === etiquetaId()">
              Etiqueta: {{ e.nombre }}
            </option>
          }
        </select>
      </div>
    </div>
  </header>

  @if (datos(); as d) {
    <div class="estadisticas__tarjetas">
      <app-tarjeta-dato
        titulo="Tests realizados"
        icono="documento"
        [valor]="'' + totalTests()"
        [detalle]="d.totalRealizaciones + ' finalizados · ' + d.realizacionesEnCurso + ' en curso'"
      />
      <app-tarjeta-dato
        titulo="Nota media"
        icono="objetivo"
        tono="turquesa"
        [valor]="nota(d.notaMedia)"
        [detalle]="comparativa()"
      />
      <app-tarjeta-dato
        titulo="% de aciertos"
        icono="acierto"
        [valor]="pctAciertos() + ' %'"
        [detalle]="'sobre ' + totalPreguntas() + ' preguntas'"
      />
      <app-tarjeta-dato
        titulo="Tiempo medio por test"
        icono="reloj"
        tono="naranja"
        [valor]="tiempoMedio()"
        detalle="en tests finalizados"
      />
    </div>

    @if (hayDatos()) {
      <div class="estadisticas__fila estadisticas__fila--evolucion">
        <section class="panel">
          <header>
            <h2>Evolución de la nota</h2>
            <p class="texto-secundario">Nota (0-10) de cada realización finalizada</p>
          </header>
          <app-grafica-evolucion
            class="estadisticas__evolucion"
            [puntos]="d.evolucion"
            [mostrarFechas]="true"
          />
        </section>

        <section class="panel">
          <header>
            <h2>Resultado global</h2>
            <p class="texto-secundario">{{ totalPreguntas() }} preguntas respondidas</p>
          </header>
          <div class="estadisticas__donut">
            <canvas baseChart type="doughnut" [data]="donut()" [options]="opcionesDonut"></canvas>
          </div>
          <ul class="leyenda">
            @for (fila of leyenda(); track fila.nombre) {
              <li class="leyenda__fila">
                <span class="leyenda__nombre">
                  <span class="leyenda__punto" [style.background]="fila.color"></span
                  >{{ fila.nombre }}
                </span>
                <strong>{{ fila.cantidad }} · {{ fila.porcentaje }} %</strong>
              </li>
            }
          </ul>
        </section>
      </div>

      <div class="estadisticas__fila estadisticas__fila--etiquetas">
        <section class="panel">
          <header>
            <h2>% de aciertos por etiqueta</h2>
            <p class="texto-secundario">Te ayuda a saber qué temas dominas</p>
          </header>
          <div class="estadisticas__barras">
            <canvas
              baseChart
              type="bar"
              [data]="barras()"
              [options]="opcionesBarras"
              [plugins]="plugins"
            ></canvas>
          </div>
        </section>

        <section class="panel">
          <header>
            <h2>Tests a reforzar</h2>
            <p class="texto-secundario">Tu nota media más baja</p>
          </header>
          <table class="tabla">
            <thead>
              <tr>
                <th>Test</th>
                <th>Intentos</th>
                <th>Media</th>
              </tr>
            </thead>
            <tbody>
              @for (t of d.testsAReforzar; track t.testId) {
                <tr>
                  <td>{{ t.testNombre }}</td>
                  <td>{{ t.intentos }}</td>
                  <td>
                    <span
                      class="badge"
                      [class.badge--verde]="t.notaMedia >= 5"
                      [class.badge--rojo]="t.notaMedia < 5"
                      >{{ nota(t.notaMedia) }}</span
                    >
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </section>
      </div>
    } @else {
      <p class="texto-secundario">
        No hay realizaciones en este periodo. Cambia el filtro o haz un test para ver tu progreso.
      </p>
    }
  }
</section>
```

### F5c · `mis-estadisticas.scss`

```scss
.estadisticas {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);

  &__cabecera {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: var(--space-4);
  }

  // Los dos desplegables de arriba a la derecha
  &__filtros {
    display: flex;
    gap: var(--space-3);

    .campo {
      width: 210px;
    }
  }

  &__tarjetas {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-4);
  }

  // Cada fila de tarjetas grandes: la primera es más ancha que la segunda
  &__fila {
    display: grid;
    gap: var(--space-4);

    &--evolucion {
      grid-template-columns: 2fr 1fr;
    }

    &--etiquetas {
      grid-template-columns: 1.5fr 1fr;
    }
  }

  &__evolucion {
    --alto-grafica: 260px;
  }

  // Chart.js se adapta al tamaño de su contenedor: necesita una altura fija
  &__donut {
    position: relative;
    height: 190px;
  }

  &__barras {
    position: relative;
    height: 240px;
  }
}

.panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);

  h2 {
    font: var(--font-h3);
  }
}

// Leyenda del donut: «● Aciertos ........ 280 · 68 %»
.leyenda {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  list-style: none;
  margin: 0;
  padding: 0;

  &__fila {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
  }

  &__nombre {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
  }

  &__punto {
    width: 8px;
    height: 8px;
    border-radius: var(--radius-full);
  }
}

// Tabla «Tests a reforzar»
.tabla {
  width: 100%;
  border-collapse: collapse;
  border: 1px solid var(--color-border);

  th,
  td {
    padding: var(--space-3) var(--space-4);
    text-align: left;
    border-bottom: 1px solid var(--color-border);
  }

  th {
    font: var(--font-caption);
    text-transform: uppercase;
    color: var(--color-text-muted);
    background: var(--color-bg);
  }
}
```

> Los contenedores de las gráficas tienen **altura fija** (`__donut`, `__barras`): Chart.js se adapta a su contenedor y sin altura no se dibuja bien.

**Commit:**

```bash
git add src/app/pages/user/mis-estadisticas
git commit -m "HU-08 front: pantalla U8 Estadísticas según el Figma"
```

## 2.7 · Paso F6 · Pantalla U1 «Inicio»

Carpeta `src/app/pages/user/inicio/` (si existe de la guía anterior, **reemplaza los tres ficheros**).

### F6a · `inicio.ts`

```ts
import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideEye } from '@lucide/angular';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../core/auth/auth-service';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import {
  formatearDiferencia,
  formatearDuracion,
  formatearNota,
  porcentaje,
} from '../../../core/formato';
import { EstadisticasResponse, RealizacionResumenResponse } from '../../../core/models';
import { Estadisticas, OPCIONES_ULTIMAS } from '../../../core/services/estadisticas';
import { GraficaEvolucion } from '../../../shared/grafica-evolucion/grafica-evolucion';
import { TarjetaDato } from '../../../shared/tarjeta-dato/tarjeta-dato';

/** U1: panel de inicio (resumen de 30 días, evolución, tests por practicar y últimas realizaciones). */
@Component({
  selector: 'app-inicio',
  imports: [DatePipe, RouterLink, LucideEye, TarjetaDato, GraficaEvolucion],
  templateUrl: './inicio.html',
  styleUrl: './inicio.scss',
})
export class Inicio implements OnInit {
  private readonly estadisticas = inject(Estadisticas);
  private readonly auth = inject(AuthService);
  private readonly avisos = inject(Avisos);

  // Para usarlas en la plantilla
  protected readonly nota = formatearNota;
  protected readonly duracion = formatearDuracion;
  protected readonly opciones = OPCIONES_ULTIMAS;

  readonly nombre = computed(() => this.auth.usuario()?.nombre ?? '');

  /** Cuántas realizaciones recientes dibuja la gráfica (pestañas «Últimas 10 / 20 / 50»). */
  readonly ultimas = signal<number>(OPCIONES_ULTIMAS[0]);
  /** Resumen de los últimos 30 días: las 4 tarjetas y «Sigue practicando». null hasta que llega. */
  readonly resumen = signal<EstadisticasResponse | null>(null);
  /** Estadísticas de las N últimas realizaciones: la gráfica de evolución. */
  readonly evolucion = signal<EstadisticasResponse | null>(null);
  /** Las 3 últimas realizaciones para la tabla de abajo. */
  readonly recientes = signal<RealizacionResumenResponse[] | null>(null);

  /** «Tests realizados» cuenta también los que están en curso. */
  readonly totalTests = computed(
    () => (this.resumen()?.totalRealizaciones ?? 0) + (this.resumen()?.realizacionesEnCurso ?? 0),
  );
  readonly totalPreguntas = computed(() => {
    const r = this.resumen();
    return r ? r.aciertosTotales + r.fallosTotales + r.enBlancoTotales : 0;
  });
  readonly pctAciertos = computed(() =>
    porcentaje(this.resumen()?.aciertosTotales ?? 0, this.totalPreguntas()),
  );

  /** Ancho (en %) de cada tramo de la barra de aciertos, fallos y en blanco. */
  readonly tramos = computed(() => {
    const r = this.resumen();
    const total = this.totalPreguntas();
    const ancho = (n: number) => (total === 0 ? 0 : (n * 100) / total);
    return {
      aciertos: ancho(r?.aciertosTotales ?? 0),
      fallos: ancho(r?.fallosTotales ?? 0),
      enBlanco: ancho(r?.enBlancoTotales ?? 0),
    };
  });

  /** Cifras bajo el título de la gráfica. La tendencia compara la mitad más nueva con la más antigua. */
  readonly cifrasGrafica = computed(() => {
    const e = this.evolucion();
    const notas = e?.evolucion.map((p) => p.nota) ?? [];
    if (e === null || notas.length === 0) {
      return null;
    }
    const media = (valores: number[]) => valores.reduce((a, b) => a + b, 0) / valores.length;
    const mitad = Math.floor(notas.length / 2);
    const tendencia =
      mitad === 0 ? null : media(notas.slice(notas.length - mitad)) - media(notas.slice(0, mitad));
    return { media: e.notaMedia, mejor: e.mejorNota, peor: Math.min(...notas), tendencia };
  });

  protected readonly textoTendencia = formatearDiferencia;

  ngOnInit(): void {
    forkJoin({
      resumen: this.estadisticas.mias({ dias: 30 }),
      evolucion: this.estadisticas.mias({ ultimas: this.ultimas() }),
      recientes: this.estadisticas.ultimasRealizaciones(3),
    }).subscribe({
      next: (datos) => {
        this.resumen.set(datos.resumen);
        this.evolucion.set(datos.evolucion);
        this.recientes.set(datos.recientes);
      },
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  cambiarUltimas(cantidad: number): void {
    this.ultimas.set(cantidad);
    this.estadisticas.mias({ ultimas: cantidad }).subscribe({
      next: (respuesta) => this.evolucion.set(respuesta),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }
}
```

> **Cosas a fijarte:**
> - Al entrar se hacen **3 peticiones a la vez** (`forkJoin`): el resumen de 30 días (tarjetas y «Sigue practicando»), las N últimas (la gráfica) y las 3 últimas realizaciones (la tabla). Si falla alguna sale **un solo** aviso.
> - Las pestañas «Últimas 10 / 20 / 50» solo vuelven a pedir la parte de la gráfica (`cambiarUltimas`).
> - `cifrasGrafica` calcula «Media del periodo», «Mejor», «Peor» y la «Tendencia» a partir de la lista de la gráfica.

### F6b · `inicio.html`

```html
<section class="inicio">
  <header class="inicio__cabecera">
    <div>
      <h1>Hola, {{ nombre() }}</h1>
      <p class="texto-secundario">Este es tu resumen de estudio de los últimos 30 días</p>
    </div>
    <a class="btn btn--primario" routerLink="/app/tests">Hacer un test</a>
  </header>

  @if (resumen(); as r) {
    <div class="inicio__tarjetas">
      <app-tarjeta-dato
        titulo="Tests realizados"
        icono="documento"
        [valor]="'' + totalTests()"
        [detalle]="'+' + r.realizacionesEsteMes + ' este mes'"
      />
      <app-tarjeta-dato
        titulo="Nota media"
        icono="objetivo"
        tono="turquesa"
        [valor]="nota(r.notaMedia)"
        detalle="sobre 10"
      />
      <app-tarjeta-dato
        titulo="Mejor nota"
        icono="premio"
        [valor]="nota(r.mejorNota)"
        [detalle]="r.mejorNotaTest ?? '—'"
      />

      <article class="aciertos">
        <header class="aciertos__cabecera">
          <span class="texto-secundario">Aciertos y fallos</span>
          <span class="texto-secundario">{{ totalPreguntas() }} preguntas</span>
        </header>
        <p class="aciertos__porcentaje">
          <strong>{{ pctAciertos() }} %</strong>
          <span class="texto-secundario">de aciertos</span>
        </p>
        <div class="aciertos__barra" aria-hidden="true">
          <span
            class="aciertos__tramo aciertos__tramo--acierto"
            [style.width.%]="tramos().aciertos"
          ></span>
          <span
            class="aciertos__tramo aciertos__tramo--fallo"
            [style.width.%]="tramos().fallos"
          ></span>
          <span
            class="aciertos__tramo aciertos__tramo--blanco"
            [style.width.%]="tramos().enBlanco"
          ></span>
        </div>
        <ul class="aciertos__leyenda texto-secundario">
          <li>
            <span class="aciertos__punto aciertos__punto--acierto"></span
            >{{ r.aciertosTotales }} aciertos
          </li>
          <li>
            <span class="aciertos__punto aciertos__punto--fallo"></span>{{ r.fallosTotales }} fallos
          </li>
          <li>
            <span class="aciertos__punto aciertos__punto--blanco"></span
            >{{ r.enBlancoTotales }} blanco
          </li>
        </ul>
      </article>
    </div>

    <div class="inicio__medio">
      <section class="panel">
        <header class="panel__cabecera">
          <div>
            <h2>Evolución de tu nota</h2>
            <p class="texto-secundario">Compara tu nota en las últimas 10, 20 o 50 realizaciones</p>
          </div>
          <div class="pestanas" role="tablist">
            @for (n of opciones; track n) {
              <button
                type="button"
                role="tab"
                class="pestanas__boton"
                [class.pestanas__boton--activa]="n === ultimas()"
                [attr.aria-selected]="n === ultimas()"
                (click)="cambiarUltimas(n)"
              >
                Últimas {{ n }}
              </button>
            }
          </div>
        </header>

        @if (cifrasGrafica(); as c) {
          <p class="cifras texto-secundario">
            <span
              >Media del periodo <strong>{{ nota(c.media) }}</strong></span
            >
            <span
              >Mejor <strong>{{ nota(c.mejor) }}</strong></span
            >
            <span
              >Peor <strong>{{ nota(c.peor) }}</strong></span
            >
            @if (c.tendencia !== null) {
              <span>
                Tendencia
                <strong [class]="c.tendencia >= 0 ? 'cifras__sube' : 'cifras__baja'">
                  {{ c.tendencia >= 0 ? '▲' : '▼' }} {{ textoTendencia(c.tendencia) }}
                </strong>
              </span>
            }
          </p>
          <app-grafica-evolucion class="inicio__grafica" [puntos]="evolucion()!.evolucion" />
        } @else {
          <p class="texto-secundario">Todavía no has terminado ningún test.</p>
        }
      </section>

      <section class="panel">
        <header>
          <h2>Sigue practicando</h2>
          <p class="texto-secundario">Tests que aún no has aprobado</p>
        </header>
        @for (t of r.testsPendientes; track t.id) {
          <article class="practicar">
            <div class="practicar__datos">
              <strong>{{ t.nombre }}</strong>
              <div class="practicar__etiquetas">
                @if (t.etiquetas[0]; as etiqueta) {
                  <span [class]="'badge badge--' + etiqueta.color.toLowerCase()">{{
                    etiqueta.nombre
                  }}</span>
                }
                <span class="texto-secundario">{{ t.numPreguntas }} preg.</span>
              </div>
            </div>
            <a class="btn btn--secundario" [routerLink]="['/app/tests', t.id, 'realizar']"
              >Empezar</a
            >
          </article>
        } @empty {
          <p class="texto-secundario">¡Estás al día! No tienes tests pendientes.</p>
        }
      </section>
    </div>

    <section class="panel">
      <header class="panel__cabecera">
        <h2>Últimas realizaciones</h2>
        <a routerLink="/app/realizaciones">Ver todas</a>
      </header>

      @if (recientes(); as filas) {
        @if (filas.length > 0) {
          <table class="tabla">
            <thead>
              <tr>
                <th>Test</th>
                <th>Fecha</th>
                <th>Duración</th>
                <th>Nota</th>
                <th><span class="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              @for (f of filas; track f.id) {
                <tr>
                  <td>{{ f.testNombre }}</td>
                  <td>{{ f.fechaInicio | date: 'dd/MM/yyyy HH:mm' }}</td>
                  <td>{{ duracion(f.fechaInicio, f.fechaFin) }}</td>
                  <td>
                    @if (f.estado === 'FINALIZADA') {
                      <span
                        class="badge"
                        [class.badge--verde]="f.nota >= 5"
                        [class.badge--rojo]="f.nota < 5"
                        >{{ nota(f.nota) }}</span
                      >
                    } @else {
                      <span class="badge badge--naranja">En curso</span>
                    }
                  </td>
                  <td class="tabla__acciones">
                    @if (f.estado === 'FINALIZADA') {
                      <a
                        class="btn-icono"
                        [routerLink]="['/app/realizaciones', f.id]"
                        aria-label="Ver resultado"
                      >
                        <svg lucideEye [size]="16"></svg>
                      </a>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        } @else {
          <p class="texto-secundario">Todavía no has hecho ningún test.</p>
        }
      }
    </section>
  }
</section>
```

> «Empezar» enlaza a `/app/tests/<id>/realizar`, la ruta que ya usa el botón de la ficha del test. El ojo de la tabla lleva al resultado (`/app/realizaciones/<id>`) y solo sale en las realizaciones finalizadas; una en curso muestra la insignia «En curso».

### F6c · `inicio.scss`

```scss
.inicio {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);

  &__cabecera {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: var(--space-4);
  }

  // Las 4 tarjetas de arriba
  &__tarjetas {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-4);
    align-items: start;
  }

  // La gráfica de U1 es más baja que la de U8
  &__grafica {
    --alto-grafica: 170px;
  }

  // Gráfica (2/3) + «Sigue practicando» (1/3)
  &__medio {
    display: grid;
    grid-template-columns: 2fr 1fr;
    gap: var(--space-4);
  }
}

// Tarjeta «Aciertos y fallos»
.aciertos {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);

  &__cabecera {
    display: flex;
    justify-content: space-between;
    gap: var(--space-2);
  }

  &__porcentaje {
    display: flex;
    align-items: baseline;
    gap: var(--space-2);

    strong {
      font: var(--font-h1);
      color: var(--color-success);
    }
  }

  &__barra {
    display: flex;
    height: 8px;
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
      background: var(--color-warning);
    }
  }

  &__leyenda {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-3);
    list-style: none;
    margin: 0;
    padding: 0;
  }

  &__punto {
    display: inline-block;
    width: 8px;
    height: 8px;
    margin-right: var(--space-1);
    border-radius: var(--radius-full);

    &--acierto {
      background: var(--color-success);
    }

    &--fallo {
      background: var(--color-danger);
    }

    &--blanco {
      background: var(--color-warning);
    }
  }
}

// Tarjetas grandes (gráfica, «Sigue practicando», tabla)
.panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);

  &__cabecera {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: var(--space-3);
  }

  h2 {
    font: var(--font-h3);
  }
}

// Pestañas «Últimas 10 / 20 / 50»
.pestanas {
  display: inline-flex;
  padding: 2px;
  background: var(--color-bg);
  border-radius: var(--radius-sm);

  &__boton {
    padding: var(--space-1) var(--space-3);
    font: var(--font-label);
    color: var(--color-text-muted);
    background: transparent;
    border: 0;
    border-radius: var(--radius-sm);
    cursor: pointer;

    &--activa {
      color: var(--color-primary);
      background: var(--color-surface);
    }
  }
}

// «Media del periodo 7,4 · Mejor 9,2 · Peor 5,2 · Tendencia ▲ +1,2»
.cifras {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-4);

  strong {
    color: var(--color-text);
  }

  &__sube {
    color: var(--color-success) !important;
  }

  &__baja {
    color: var(--color-danger) !important;
  }
}

// Cada test de «Sigue practicando»
.practicar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);

  &__datos {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    min-width: 0;
  }

  &__etiquetas {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
}

// Tabla «Últimas realizaciones»
.tabla {
  width: 100%;
  border-collapse: collapse;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);

  th,
  td {
    padding: var(--space-3) var(--space-4);
    text-align: left;
    border-bottom: 1px solid var(--color-border);
  }

  th {
    font: var(--font-caption);
    text-transform: uppercase;
    color: var(--color-text-muted);
    background: var(--color-bg);
  }

  &__acciones {
    text-align: right;
  }
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
}
```

**Commit:**

```bash
git add src/app/pages/user/inicio
git commit -m "HU-08 front: pantalla U1 Inicio según el Figma"
```

## 2.8 · Paso F7 · Enganchar las rutas

**Fichero:** `src/app/app.routes.ts`. Si ya hiciste la guía anterior, **esto ya está hecho**: comprueba que las dos rutas apuntan a `Inicio` y `MisEstadisticas`. Si no, dentro del bloque `path: 'app'`, sustituye estas dos líneas:

```ts
      { path: 'inicio', loadComponent: pendiente, data: { pantalla: 'U1 · Inicio' } },
```

```ts
      { path: 'estadisticas', loadComponent: pendiente, data: { pantalla: 'U8 · Estadísticas' } },
```

por estos bloques:

```ts
      {
        path: 'inicio',
        loadComponent: () => import('./pages/user/inicio/inicio').then((m) => m.Inicio),
        data: { pantalla: 'U1 · Inicio' },
      },
      {
        path: 'estadisticas',
        loadComponent: () =>
          import('./pages/user/mis-estadisticas/mis-estadisticas').then((m) => m.MisEstadisticas),
        data: { pantalla: 'U8 · Estadísticas' },
      },
```

> **No ejecutes Prettier sobre `app.routes.ts` entero**: en `develop` hay líneas de otras HU sin formatear.

**Commit** (si has tocado el fichero):

```bash
git add src/app/app.routes.ts
git commit -m "HU-08 front: rutas de U1 y U8"
```

## 2.9 · Probar las pantallas (contra el Figma)

Arranca el back **desde tu rama** y el front:

```bash
# Terminal 1 (opify-backend, rama feature/HU-08-estadisticas)
./mvnw spring-boot:run
# Terminal 2 (opify-frontend)
npm start
```

Abre <http://localhost:4200>, **inicia sesión con `user` / `user1234`** y ve a las pantallas. Compara **cada elemento con tu captura del Figma** (la lista de abajo dice qué cifras te tienen que salir con el seed).

### U1 · `/app/inicio`

| Elemento del Figma | Debe verse |
|---|---|
| Cabecera | «Hola, Pablo», «Este es tu resumen de estudio de los últimos 30 días» y el botón verde «Hacer un test» (lleva al catálogo) |
| Tests realizados | **17** · «+11 este mes» (el 11 cambia con los días) |
| Nota media | **5,8** · «sobre 10» |
| Mejor nota | **9,0** · «Estatuto de Autonomía de Andalucía» |
| Aciertos y fallos | «64 preguntas», **64 %** de aciertos, barra verde/roja/naranja y leyenda «41 aciertos · 14 fallos · 9 blanco» |
| Evolución de tu nota (pestaña **Últimas 10**) | Línea verde con relleno y puntos huecos (10 puntos). Media del periodo **7,0** · Mejor **9,0** · Peor **4,2** · Tendencia **▲ +0,9** |
| Pestaña **Últimas 20** | 19 puntos. Media **5,4** · Mejor **9,0** · Peor **2,5** · Tendencia **▲ +3,5** |
| Sigue practicando | 1 test: «Constitución Española · básico», una insignia de etiqueta, «4 preg.» y «Empezar» (abre el test) |
| Últimas realizaciones | 3 filas: la «En curso» (sin duración), la de ayer (**06:00**, nota **4,3** en rojo) y la de hace 2 días (**08:00**, nota **9,0** en verde). «Ver todas» → Mis realizaciones; el ojo → el resultado |

### U8 · `/app/estadisticas`

| Elemento del Figma | Debe verse |
|---|---|
| Cabecera | «Estadísticas» y dos desplegables: «Periodo: Últimos 30 días» y «Etiqueta: Todas» |
| Tests realizados | **17** · «16 finalizados · 1 en curso» |
| Nota media | **5,8** · «+2,3 vs. mes anterior» |
| % de aciertos | **64 %** · «sobre 64 preguntas» |
| Tiempo medio por test | **8 min** · «en tests finalizados» |
| Evolución de la nota | Línea de 16 puntos con las fechas `dd/MM` debajo |
| Resultado global | Donut verde/rojo/naranja y leyenda «Aciertos **41 · 64 %**», «Fallos **14 · 22 %**», «En blanco **9 · 14 %**»; subtítulo «64 preguntas respondidas» |
| % de aciertos por etiqueta | 4 barras con el % encima: Constitución **63%**, Estatuto de Andalucía **66%**, Fácil **63%**, Medio **66%** (todas naranjas: están entre el 50 y el 70 %) |
| Tests a reforzar | 2 filas: «Constitución Española · básico» (8 intentos, **5,3**) y «Estatuto de Autonomía de Andalucía» (8 intentos, **6,2**), con la media en insignia verde |
| Periodo → **Últimos 7 días** | **6** tests (5 finalizados · 1 en curso), nota media **7,4**, «+0,7 vs. periodo anterior», % de aciertos **80 %**, 5 puntos en la línea |
| Etiqueta → **Medio** | **8** tests, nota media **6,2**, solo 2 barras (Estatuto de Andalucía y Medio) y 1 fila en «Tests a reforzar» |
| Periodo sin datos (p. ej. con `lucia`) | Tarjetas a 0 y el mensaje «No hay realizaciones en este periodo…», sin errores |
| Back parado y recarga | Aviso rojo con el error, sin romper la pantalla |

> Con el seed todas las barras caen en el naranja; para ver verde y rojo habría que tener etiquetas con más o menos aciertos. La lógica de colores está en `colorBarra()`.

## 2.10 · Comprobaciones finales y Pull Request del frontend

```bash
npm test -- --watch=false            # todo en verde
npm run build                        # igual que el CI
npx prettier --check src/app/core/formato*.ts src/app/core/services/estadisticas*.ts src/app/core/models/estadisticas.ts src/app/shared/tarjeta-dato src/app/shared/grafica-evolucion src/app/pages/user/inicio src/app/pages/user/mis-estadisticas
git status                       # working tree clean
git diff origin/develop --stat   # package.json, package-lock.json, app.routes.ts, el modelo, el servicio (+spec), formato (+spec) y las 4 carpetas
```

- Si `npm run build` falla con `Inlining of fonts failed ... fonts.googleapis.com`, es solo falta de internet en tu máquina; en el CI sí hay red. Para comprobar el código: `npx ng build --configuration development`.
- Chart.js solo se descarga al entrar en esas pantallas: el tamaño inicial de la app no cambia.

Haz esto **después** de abrir la PR del backend:

```bash
git push -u origin feature/HU-08-estadisticas
```

En GitHub (repo `opify-frontend`): **Base `develop`** · Compare `feature/HU-08-estadisticas`. Pega `PR_HU-08_estadisticas_front.md`, sustituye `Closes #<n>`, **añade la captura de tu pantalla al lado de la del Figma** (U1 y U8) y sube tu log de la IA (`ia/molinahejav26-ops/HU-08_front_2026-12-18.md`). **Tú no mergeas.**

**Si GitHub avisa de conflictos** (`git fetch origin` y `git merge origin/develop`):

- En `package.json`: quédate con **las dos** listas de dependencias; para recomponer el lock: `git checkout origin/develop -- package-lock.json` y `npm install`.
- En `app.routes.ts`: conserva los dos lados (lo suyo y tus 2 `loadComponent`).
- Después de resolver: `git add <fichero>`, `git commit`, `git push`.

## 2.11 · Problemas frecuentes (frontend)

| Síntoma | Causa probable y solución |
|---|---|
| Te manda a `/login` | No has iniciado sesión o el token caducó (8 h): entra con `user` / `user1234` |
| Con `admin` no ves las pantallas | Es correcto: `/app/...` es solo para USER |
| Aviso rojo al entrar | El back no está arrancado o no es tu rama (faltan los campos nuevos). Mira la terminal del back |
| `NaN`, `undefined` o campos vacíos en las tarjetas | El back no devuelve los campos nuevos: comprueba que arrancaste el back de **tu rama** con el DTO ampliado |
| Error `CORS` en la consola | El front debe correr en `http://localhost:4200` |
| Las gráficas no se ven / altura 0 | Falta la altura del contenedor (`.estadisticas__donut`, `.estadisticas__barras`, o `--alto-grafica` en la gráfica de línea) |
| `"line" is not a registered controller` (o similar) | Falta `providers: [provideCharts(withDefaultRegisterables())]` en el componente (la gráfica de línea ya lo lleva; U8 lo necesita para el donut y las barras) |
| `Can't bind to 'data' since it isn't a known property of 'canvas'` | Falta `BaseChartDirective` en el `imports` del componente |
| `'app-tarjeta-dato' is not a known element` | Falta `TarjetaDato` en el `imports` del componente |
| `Cannot find module '../../../shared/...'` | Comprueba el nombre de la carpeta (`tarjeta-dato`, `grafica-evolucion`) y la profundidad de la ruta relativa |
| Los números salen con punto («7.4») | La pantalla no usa `nota(...)`/`formatearNota`: revisa la plantilla |
| La barra de aciertos no se ve | `.aciertos__barra` necesita `display: flex` y altura; revisa el `.scss` |
| La ruta sigue mostrando «Pendiente» | No cambiaste el `loadComponent` de esa ruta, o `ng serve` no recargó: párala y `npm start` |
| `npm install ng2-charts` da error de versiones | Estás en una rama antigua (falta `@angular/cdk`): `git pull origin develop` y `npm ci` |

---

## 3 · Para ajustar detalles finos contra el Figma

Si al compararlo con el Figma algo no coincide (un tamaño, un color, un espacio), esta tabla dice **dónde tocar**:

| Aspecto | Dónde se cambia |
|---|---|
| Orden o disposición de los bloques | `*.html` y el `grid` del `*.scss` de cada pantalla |
| Textos exactos | `*.html` |
| Colores, bordes, radios, espacios | `*.scss`, con las variables de `src/styles/_tokens.scss` (`--color-*`, `--space-*`, `--radius-*`) |
| Colores de las gráficas | Constantes `COLOR_*` en `mis-estadisticas.ts` y `VERDE` en `grafica-evolucion.ts` |
| Alto de las gráficas | `--alto-grafica` (línea) y las alturas de `__donut` y `__barras` (U8) |
| Estilo de la línea (relleno, puntos, curvatura) | `datos` en `grafica-evolucion.ts` |
| Qué cuenta como «pendiente», «a reforzar» o «este mes» | `EstadisticasService` (ver tabla de suposiciones del apartado 0) |

Si me pasas una captura de **tu pantalla ya funcionando** junto a la del Figma, te digo qué ajustar con el detalle exacto.
