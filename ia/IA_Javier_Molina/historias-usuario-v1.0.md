# Historias de usuario Opify v1.0 (borrador para revisar)

Calendario propuesto: hoy lunes 14/12. Integración completa el 21/12, pruebas el 22/12 y tag `v1.0` el 22/12 por la tarde (la entrega límite es el 23/12 a las 11:00). Límite WIP: 2 tarjetas "In progress" por persona.

## Reglas para no bloquearnos

1. **Seguridad abierta hasta HU-02.** `SecurityConfig` sigue en `permitAll` y solo lo toca davi. Cada uno pone desde el primer día `@PreAuthorize` con el rol correcto en sus endpoints: no hacen nada hasta que HU-02 active la seguridad por método, y ese día funcionan solos.
2. **Usuario actual provisional.** HU-01 crea en el back un servicio `UsuarioActual` que de momento devuelve el usuario `user` del DataSeed. Todo endpoint "mío" (perfil, favoritos, realizaciones, estadísticas) lo usa. Cuando llegue el JWT, davi cambia solo esa clase.
3. **Front sin login.** Los guards y el interceptor dejan pasar todo, así que cualquiera entra en `/app/...` o `/admin/...` directamente para maquetar y probar.
4. **Datos de prueba.** El DataSeed ya trae 3 usuarios, etiquetas, preguntas, tests, 1 realización y 2 favoritos. Si alguien necesita más, los añade al final en un bloque propio comentado con su nombre.
5. **Cada uno es dueño de sus ficheros.** Un service/controller por HU (por ejemplo, el historial de realizaciones va en su propio controller y service, separado del de realizar test). Así casi no hay conflictos de merge.
6. **El contrato manda.** `docs/API.md` y `core/models` del front. Si cambias un DTO, cambias back + interface front + API.md en el mismo PR y avisas por el grupo.

## Dependencias que quedan y cómo esquivarlas

| Dependencia | Quién espera | Cómo no quedarse parado |
|---|---|---|
| HU-01 (layout y componentes comunes) | Todos | Es lo primero (14–15/12). Mientras, se maqueta la página sin layout. |
| HU-02 (JWT real) | Todos al final | Reglas 1, 2 y 3. Debe estar mergeada antes del 18/12. |
| HU-06 crea realizaciones que usan HU-07 y HU-08 | Javi | Trabaja con la realización del DataSeed y añade más en su bloque. |
| HU-11 (formulario de test) necesita `GET /preguntas` de HU-10 | raul | Ese endpoint es el **primer PR** de perezacmar25-cpu (14–15/12). Mientras, raul hace listado, detalle y borrado. |

## Reparto

| Persona | HU (orden recomendado) | Carga |
|---|---|---|
| davidiazstoica05-ux | HU-01, HU-02, HU-03, HU-13 | 17 |
| perezacmar25-cpu | HU-10 (empezando por GET /preguntas), HU-06, HU-12 | 18 |
| raul2703 | HU-04, HU-11, HU-05 | 16 |
| Javi | HU-07, HU-08, HU-09 | 18 |

(Carga en puntos aproximados: S=3–4, M=5–6, L=7–8.)

---

### HU-01 · Preparar la base común del proyecto · davidiazstoica05-ux · S (3)
Como equipo, queremos un esqueleto común para trabajar en paralelo sin pisarnos.
**Back**
- [ ] Servicio `UsuarioActual` provisional que devuelve el usuario `user` del DataSeed (con TODO para HU-02)
- [ ] Comprobar que los perfiles dev (H2 + DataSeed) y prod (PostgreSQL vacío) arrancan
**Front**
- [ ] Layout USER con menú lateral (U1, U2, U6, U8, U11, U9) y layout ADMIN (A1, A2, A6, A10, A12, A14) según Figma
- [ ] Componente paginador para `PageResponse`
- [ ] Diálogo de confirmación de borrado reutilizable
- [ ] Gestión de errores Problem Details (aviso con `title`/`detail` y errores por campo)
**Repo**
- [ ] Proteger `develop` y `main` con 2 aprobaciones en los dos repos
- [ ] Plantilla de PR y carpeta `ia/<nombre>` para cada miembro

### HU-02 · Registrarse e iniciar sesión con JWT · davidiazstoica05-ux · L (8)
Como visitante, quiero registrarme e iniciar sesión para usar la app según mi rol.
**Back**
- [ ] Servicio de tokens JWT (generar y validar) y filtro JWT
- [ ] `SecurityConfig` stateless: `/auth/register` y `/auth/login` públicos, resto autenticado; activar seguridad por método
- [ ] `UserDetailsService` con la entidad Usuario (rechaza usuarios inactivos)
- [ ] `POST /auth/register` (rol USER, Bean Validation, 409 si username o email existen)
- [ ] `POST /auth/login` devuelve `LoginResponse`
- [ ] 401 y 403 en formato Problem Details
- [ ] `UsuarioActual` lee el usuario del token (sustituye al provisional)
**Front**
- [ ] `AuthService`: login, registro, logout, token y usuario en localStorage, rol actual
- [ ] Pantalla Login con Reactive Forms y errores de la API
- [ ] Pantalla Registro con validaciones (email, contraseñas iguales)
- [ ] Completar `authGuard`, `roleGuard` y `jwtInterceptor` (401 cierra sesión)
- [ ] Redirigir tras login según rol y botón "Salir" en los dos layouts

### HU-03 · Gestionar mi perfil, contraseña y baja · davidiazstoica05-ux · M (5)
Como USER, quiero ver y editar mis datos, cambiar la contraseña y darme de baja.
**Back**
- [ ] `GET /auth/me` y `PUT /auth/me` (409 si el email ya existe)
- [ ] `PUT /auth/password` comprobando la contraseña actual
- [ ] `DELETE /auth/me` como baja lógica (`activo = false`)
**Front**
- [ ] U9 Mi perfil: formulario de datos y formulario de contraseña (Reactive Forms)
- [ ] U10 diálogo de baja que cierra sesión al confirmar

### HU-04 · Buscar tests en el catálogo y ver su detalle · raul2703 · M (5)
Como USER, quiero buscar tests por nombre y etiqueta y ver su detalle para elegir cuál hacer.
**Back**
- [ ] `GET /tests?q=&etiqueta=` paginado (Specification o consulta derivada)
- [ ] Un USER solo ve tests publicados (rol del `UsuarioActual`)
- [ ] Grafo de entidad para cargar etiquetas sin N+1
**Front**
- [ ] `TestService` en el front
- [ ] U2 Catálogo: tarjetas, buscador, filtro por etiqueta (`GET /etiquetas`) y paginador
- [ ] U3 Detalle de test con botón "Empezar" hacia U4

### HU-05 · Marcar tests como favoritos · raul2703 · S (4)
Como USER, quiero guardar tests en favoritos para encontrarlos rápido.
**Back**
- [ ] `GET /favoritos` paginado
- [ ] `PUT /favoritos/{testId}` (idempotente) y `DELETE /favoritos/{testId}`
- [ ] Campo `favorito` en `TestResumenResponse` para el usuario actual (actualizar API.md e interface)
**Front**
- [ ] `FavoritoService` y componente botón corazón reutilizable
- [ ] Corazón en U2 y U3
- [ ] U11 Mis favoritos con opción de quitar

### HU-06 · Realizar un test y ver el resultado · perezacmar25-cpu · L (8)
Como USER, quiero hacer un test y ver mi nota con la corrección de cada pregunta.
**Back**
- [ ] `POST /tests/{id}/realizaciones` (sin revelar las opciones correctas)
- [ ] `POST /realizaciones/{id}/finalizar` con la corrección de API.md (aciertos, fallos, en blanco, penalización, nota 0–10); solo el dueño; 409 si ya estaba finalizada
- [ ] `GET /realizaciones/{id}` (dueño o ADMIN) con la corrección
- [ ] Tests unitarios de la corrección
**Front**
- [ ] `RealizacionService` (iniciar, finalizar, obtener)
- [ ] U4 Realizar test: selección de opciones, navegación entre preguntas, temporizador si hay `tiempoLimiteMin`, confirmar al finalizar
- [ ] U5 Resultado: nota, aciertos, fallos, en blanco y corrección por pregunta

### HU-07 · Consultar y borrar el historial de realizaciones · Javi · M (5)
Como USER, quiero ver y borrar mis realizaciones; como ADMIN, las de todos.
**Back** (controller y service propios, separados de HU-06)
- [ ] `GET /realizaciones/mias` paginado, más recientes primero
- [ ] `DELETE /realizaciones/{id}` (dueño o ADMIN)
- [ ] `GET /admin/realizaciones` paginado con filtro por usuario o test
**Front**
- [ ] U6 Mis realizaciones con enlace a U5 y U7 diálogo de borrado
- [ ] A12 Realizaciones (admin) y A13 diálogo de borrado

### HU-08 · Ver mis estadísticas y el panel de inicio · Javi · L (7)
Como USER, quiero ver gráficas de mi progreso para saber cómo voy.
**Back**
- [ ] `GET /estadisticas/mias?ultimas=10|20|50` con `EstadisticasResponse` (consultas agregadas)
- [ ] Más realizaciones de ejemplo en el DataSeed (bloque propio)
**Front**
- [ ] Instalar librería de gráficos (por ejemplo ng2-charts)
- [ ] U1 Inicio: tarjeta de aciertos/fallos, filtro 10/20/50 realizaciones y accesos rápidos
- [ ] U8 Estadísticas: evolución de la nota (línea), por etiqueta (barras), aciertos/fallos/en blanco (donut)

### HU-09 · Gestionar usuarios como administrador · Javi · M (6)
Como ADMIN, quiero dar de alta, editar y borrar usuarios.
**Back**
- [ ] `GET /usuarios` paginado con búsqueda y `GET /usuarios/{id}`
- [ ] `POST` y `PUT /usuarios` (contraseña cifrada, 409 si hay duplicados)
- [ ] `DELETE /usuarios/{id}` (un admin no puede borrarse a sí mismo)
**Front**
- [ ] A14 Usuarios, A15 Detalle, A16 formulario crear/editar y A17 diálogo de borrado

### HU-10 · Gestionar el banco de preguntas · perezacmar25-cpu · L (7)
Como ADMIN, quiero crear y mantener preguntas reutilizables.
**Back**
- [ ] **Primer PR:** `GET /preguntas` paginado con búsqueda (lo necesita HU-11)
- [ ] `GET /preguntas/{id}`
- [ ] `POST` y `PUT /preguntas` con opciones (mínimo 2, al menos 1 correcta, si no 400)
- [ ] `DELETE /preguntas/{id}` (409 si está en algún test)
**Front**
- [ ] `PreguntaService`
- [ ] A6 Banco de preguntas y A7 Detalle
- [ ] A8 formulario con lista dinámica de opciones (FormArray) y A9 diálogo de borrado

### HU-11 · Gestionar tests como administrador · raul2703 · L (7)
Como ADMIN, quiero crear, editar, publicar y borrar tests.
**Back**
- [ ] `POST` y `PUT /tests` con `TestRequest` (preguntas con puntuación y orden, etiquetas) y validaciones
- [ ] `DELETE /tests/{id}` (decidir y documentar: 409 si tiene realizaciones o borrado en cascada)
**Front**
- [ ] A2 Tests (incluye no publicados) y A3 Detalle
- [ ] A4 formulario: datos, etiquetas, selector de preguntas (`GET /preguntas`) y puntuación por pregunta
- [ ] A5 diálogo de borrado

### HU-12 · Gestionar etiquetas · perezacmar25-cpu · S (3)
Como ADMIN, quiero crear, editar y borrar etiquetas para clasificar tests.
**Back**
- [ ] `POST`, `PUT` y `DELETE /etiquetas` (409 si el nombre existe)
**Front**
- [ ] A10 Etiquetas con formulario (nombre y color) y A11 diálogo de borrado

### HU-13 · Ver el panel de administración · davidiazstoica05-ux · S (1)
Como ADMIN, quiero un resumen de la actividad al entrar.
**Back**
- [ ] Revisar `GET /admin/resumen` (ya existe) y añadir lo que falte del Figma
**Front**
- [ ] A1 Panel con las tarjetas de resumen y accesos a cada gestión

### HU-14 · Entregar la versión 1.0 · todos (coordina davidiazstoica05-ux)
- [ ] Cada uno sube su exportación de IA a `ia/<nombre>/tarea_fecha.md`
- [ ] README de cada repo con cómo arrancar (dev y prod) y usuarios de prueba
- [ ] Prueba completa con los dos roles el 22/12
- [ ] Merge de `develop` a `main` y tag `v1.0` en los dos repos antes del 23/12 a las 11:00
