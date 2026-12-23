Closes #<!-- número de la issue de HU-08 en opify-backend -->

## HU y qué hace

**HU-08 · Ver mis estadísticas y el panel de inicio (back)**

Añade el endpoint que alimenta el panel de inicio (U1) y las gráficas de estadísticas (U8): `GET /estadisticas/mias?ultimas=10|20|50`. Devuelve el `EstadisticasResponse` que ya existía en el proyecto, calculado con las últimas N realizaciones **finalizadas** del usuario autenticado. Esta PR es solo el **back**; las pantallas van en la PR del repo `opify-frontend` (hay que mergear primero esta).

| Pieza | Dónde | Cómo se usa |
|---|---|---|
| Endpoint | `controller/EstadisticasController.java` | `GET /estadisticas/mias?ultimas=10` (USER). `ultimas` por defecto 10; solo vale 10, 20 o 50 |
| Service | `service/EstadisticasService.java` | Valida `ultimas`, pide las N últimas finalizadas y calcula resumen, evolución y media por etiqueta. Usa `UsuarioActual` |
| Repositorio | `repository/EstadisticasRepository.java` | Una consulta derivada: `findByUsuarioIdAndEstado(usuarioId, estado, pageable)` con el grafo `Realizacion.resumen` |
| Datos de prueba | `config/DataSeed.java` | Bloque propio «HU-08 (Javi)»: 14 realizaciones finalizadas más de `user` y un método auxiliar |
| Contrato | `docs/API.md` | Fila en ✅ y un apartado con los detalles (valores de `ultimas`, orden y redondeo) |

## Cómo probarlo

1. `git fetch && git switch feature/HU-08-estadisticas`
2. Perfil dev: `./mvnw spring-boot:run`. En el log del seed deben salir **19 realizaciones**.
3. Login: `POST http://localhost:8080/auth/login` con `{"username":"user","password":"user1234"}` y copiar el `token`. En las siguientes peticiones: cabecera `Authorization: Bearer <token>`.
4. `GET /estadisticas/mias` (por defecto `ultimas=10`):
   - `totalRealizaciones: 10`, `notaMedia: 6.97`, `mejorNota: 9.0`.
   - `aciertosTotales: 31`, `fallosTotales: 5`, `enBlancoTotales: 4`.
   - `evolucion` con 10 puntos, de la más antigua a la más nueva: notas `5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 7.5, 9.0, 4.17`.
   - `porEtiqueta` en orden alfabético: `Constitución` (5 · 6.43), `Estatuto de Andalucía` (5 · 7.5), `Fácil` (5 · 6.43), `Medio` (5 · 7.5).
5. `?ultimas=20` y `?ultimas=50`: `totalRealizaciones: 16`, `notaMedia: 5.76`, aciertos/fallos/en blanco `41/14/9`.
6. `?ultimas=7` (o `abc`) → **400** con Problem Details. Sin token → **401**. Con el token de `admin` → **403**.
7. `./mvnw -B verify`.

> Los números son los de un arranque recién hecho (H2 en memoria). Si se hacen tests desde la app, aparecen realizaciones nuevas y los totales cambian; reiniciar el back vuelve a los datos de partida.

## Qué mirar con más atención

- `EstadisticasService.calcular()`: recibe las realizaciones ya ordenadas de más antigua a más nueva y agrupa con `DoubleSummaryStatistics`. Sin datos devuelve todo a 0 y listas vacías (no da error, y evita el `-Infinity` que daría el máximo de una estadística vacía).
- Solo cuentan las `FINALIZADA`: una realización en curso todavía no tiene nota.
- Cada realización cuenta una vez en **cada** etiqueta de su test (un test con 2 etiquetas suma en las dos).
- El service lee `test.etiquetas` (carga perezosa) dentro de `@Transactional(readOnly = true)`; con `@BatchSize(20)` en `Test.etiquetas` se cargan por bloques, no una consulta por realización.

## Decisiones y cosas pendientes

- **Cálculo en Java y no con `GROUP BY` en base de datos:** cada `Realizacion` ya guarda nota, aciertos, fallos y en blanco, y como mucho se agrupan 50 filas. Es más fácil de leer y de depurar. Si más adelante hace falta optimizar, se cambia dentro del service sin tocar el contrato.
- **Repositorio propio (`EstadisticasRepository`)** para no tocar `RealizacionRepository`, que también modifican otras HU.
- **Bloque de seed propio**, antes de la sección de favoritos. Si hay conflicto de merge en `DataSeed`, se conservan los dos bloques.
- **No he podido arrancar Spring ni ejecutar `./mvnw verify` en el entorno donde se ha escrito.** Se ha comprobado la sintaxis y se ha ejecutado la lógica de `calcular()` aparte con los datos del seed. Hay que confirmar que **el CI queda en verde**.
- Esta PR no incluye tests unitarios (la HU-08 no los pide).

## Capturas

No aplica: esta PR no cambia ninguna pantalla.

## Checklist

- [ ] El CI (job `build`) está en verde.
- [x] La PR va a `develop` y solo toca ficheros de mi HU (el repositorio, el service y el controller nuevos, su bloque del `DataSeed` y `docs/API.md`).
- [x] No cambia ningún DTO: no hace falta tocar `core/models` del front.
- [x] Endpoint nuevo con su `@PreAuthorize`.
- [x] Sin `System.out.println`, código comentado ni ficheros de mi máquina.
- [ ] He subido el log de la IA a `ia/molinahejav26-ops/HU-08_2026-12-17.md`.
