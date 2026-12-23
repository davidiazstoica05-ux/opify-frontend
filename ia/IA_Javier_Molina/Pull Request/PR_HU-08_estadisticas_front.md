Closes #<!-- número de la issue de HU-08 en opify-frontend -->

## HU y qué hace

**HU-08 · Ver mis estadísticas y el panel de inicio (front)**

Añade las dos pantallas de progreso del USER: el panel de inicio **U1** (tarjeta de aciertos, fallos y en blanco, filtro de las últimas 10, 20 o 50 realizaciones y accesos rápidos) y la pantalla **U8 Estadísticas** con tres gráficas: evolución de la nota (línea), nota media por etiqueta (barras) y aciertos/fallos/en blanco (donut). Instala `ng2-charts` y `chart.js`. Esta PR es solo el **front**: el endpoint está en la PR del repo `opify-backend` (**hay que mergear primero esa**).

| Pieza | Dónde | Cómo se usa |
|---|---|---|
| Dependencias | `package.json`, `package-lock.json` | `ng2-charts` 11 (compatible con Angular 22) y `chart.js` 4. Hay que hacer `npm ci` |
| Servicio | `core/services/estadisticas.ts` | `mias(ultimas)` llama a `GET /estadisticas/mias`. Exporta `OPCIONES_ULTIMAS` (10, 20, 50) para el filtro |
| U1 Inicio | `pages/user/inicio/` | Tarjeta con aciertos, fallos y en blanco y una barra por tramos (CSS, sin Chart.js); resumen de nota media y mejor nota; accesos rápidos al catálogo, realizaciones, estadísticas y favoritos |
| U8 Estadísticas | `pages/user/mis-estadisticas/` | Filtro 10/20/50, tres cifras de resumen y las tres gráficas con `baseChart` |
| Rutas | `app.routes.ts` | Solo se cambian los dos `loadComponent` de `app/inicio` y `app/estadisticas` |
| Tests | `estadisticas.spec.ts` | 2 tests del servicio: URL y parámetro, y que devuelve lo que responde el back |

## Cómo probarlo

1. Back desde la rama `feature/HU-08-estadisticas` (perfil dev): `./mvnw spring-boot:run`. Front: `npm ci` y `npm start`.
2. Entrar en `http://localhost:4200` con **`user` / `user1234`** (te lleva a `/app/inicio`).
3. `/app/inicio` (filtro en 10):
   - Tarjeta: **31** aciertos, **5** fallos, **4** en blanco; barra verde ≈ 77,5 %, roja ≈ 12,5 %, gris ≈ 10 %.
   - Texto: «Nota media 6.97 · mejor nota 9 · 10 realizaciones».
   - Filtro 20 → **41 / 14 / 9** y «Nota media 5.76 · mejor nota 9 · 16 realizaciones».
   - 4 accesos rápidos (los que apuntan a pantallas de otras HU aún sin mergear muestran *Pendiente*).
4. `/app/estadisticas`:
   - Tres cifras: 10 realizaciones, nota media 6.97, mejor nota 9.
   - Línea de **10 puntos** (5.5 … 9 y, al final, 4.17); al pasar el ratón sale la nota y el nombre del test.
   - **4 barras**: Constitución 6.43, Estatuto de Andalucía 7.5, Fácil 6.43, Medio 7.5 (el tooltip dice «5 realizaciones»).
   - Donut con 31 / 5 / 4 y su leyenda.
   - Filtro 20 y 50 → 16 realizaciones y las gráficas se redibujan.
5. Con el back parado: aviso rojo y la pantalla no se rompe. Con `admin`, las rutas `/app/...` redirigen a su zona.
6. `npm test -- --watch=false` (todo en verde) y `npm run build`.

## Qué mirar con más atención

- `provideCharts(withDefaultRegisterables())` está en los `providers` de `MisEstadisticas` (no en `app.config.ts`): así no se toca un fichero común y el registro de Chart.js solo se carga con esa pantalla.
- Los datos de cada gráfica son `computed` de la *signal* `datos`; al cambiar el filtro se pide de nuevo la API y todo se redibuja solo (la app no usa zone.js).
- Los colores de las gráficas son los valores `#...` de `_tokens.scss` (Chart.js pinta en un `canvas` y no entiende `var(--color-...)`).
- `.estadisticas__lienzo` tiene altura fija a propósito: Chart.js se adapta a su contenedor y sin altura la gráfica no se dibuja bien.
- Chart.js (~228 kB) solo se descarga al entrar en U8: no afecta al tamaño inicial de la app.

## Decisiones y cosas pendientes

- **U1 no usa Chart.js:** la «tarjeta de aciertos/fallos» es una barra de CSS. Si el Figma pide un gráfico, se cambia sin tocar el back.
- **Accesos rápidos de U1:** enlazan a `/app/tests`, `/app/realizaciones`, `/app/estadisticas` y `/app/favoritos`. Los que aún no tienen pantalla real muestran *Pendiente*.
- Cambios de `package.json` y del lock: si otra HU añade dependencias, el conflicto se resuelve conservando las dos listas y regenerando el lock con `npm install`.
- `app.routes.ts` también lo tocan otras HU: si hay conflicto de merge, se conservan los dos lados.

## Capturas

<!-- U1 con datos y U1 vacía; U8 con las tres gráficas (con el filtro en 10 y en 20). Al lado de la pantalla del Figma (U1 y U8), como pide la plantilla. -->

## Checklist

- [ ] El CI (job `build`) está en verde.
- [x] La PR va a `develop` y solo toca ficheros de mi HU (dependencias, el servicio, dos carpetas de `pages` y dos líneas de `app.routes.ts`).
- [x] No cambia ningún DTO ni las interfaces de `core/models`.
- [x] Pantallas nuevas con su ruta en `app.routes.ts` (los dos `loadComponent`).
- [x] Sin `console.log`, código comentado ni ficheros de mi máquina (`.vscode/`, `.env`, sin `analytics` en `angular.json`).
- [ ] Captura de U1 y U8 al lado del Figma.
- [ ] He subido el log de la IA a `ia/molinahejav26-ops/HU-08_front_2026-12-17.md`.
