Closes #12

## HU y qué hace

**HU-09 · Gestionar usuarios como administrador (back)**

Añade los cinco endpoints para que un ADMIN dé de alta, consulte, edite y borre usuarios: listado paginado con búsqueda y filtro por rol, detalle, alta, edición y borrado. Todo va en su propio `UsuarioController` y `UsuarioService`, solo para el rol ADMIN. La contraseña se guarda cifrada con el `PasswordEncoder` que ya existe y nunca se devuelve. Esta PR es solo el back: las pantallas A14–A17 están en la PR de `opify-frontend` (hay que mergear primero esta).

| Pieza | Dónde | Cómo se usa |
|---|---|---|
| Listado | `UsuarioController` · `GET /usuarios?q=&rol=` | Paginado (10 por página, más recientes primero). `q` busca en username, nombre, apellidos y email, sin distinguir mayúsculas ni tildes; `rol` filtra por USER o ADMIN |
| Detalle | `GET /usuarios/{id}` | 404 si no existe |
| Alta | `POST /usuarios` | 201. Contraseña obligatoria (400 si falta). 409 si el username o el email ya existen |
| Edición | `PUT /usuarios/{id}` | Contraseña vacía = no se cambia. 409 por duplicados (el propio usuario no cuenta como repetido) |
| Borrado | `DELETE /usuarios/{id}` | 204. 409 si es uno mismo o si tiene realizaciones |
| Servicio | `service/UsuarioService.java` | Reglas de negocio y cifrado de la contraseña |
| Búsqueda | `UsuarioRepository.buscar(...)` | Consulta JPQL con `translate` (igual que preguntas y tests) |
| Contrato | `docs/API.md` | Las cinco filas de «Usuarios» pasan a ✅ y se documenta la decisión del borrado |

## Cómo probarlo

1. `./mvnw spring-boot:run` (perfil dev, con el seed). Login con `POST /auth/login` y `admin` / `admin1234`; el token va en *Authorization → Bearer Token*.
2. `GET /usuarios` devuelve la página. `GET /usuarios?q=lucia` y `GET /usuarios?rol=ADMIN` filtran. Una búsqueda sin tilde encuentra nombres con tilde.
3. `POST /usuarios` con `{ "nombre": "Ana", "apellidos": "García", "username": "ana", "email": "ana@opify.es", "password": "ana12345", "rol": "USER", "activo": true }`:
   - 201 la primera vez, 409 si se repite, 400 sin `password` y 400 con menos de 8 caracteres.
   - Login con `ana` / `ana12345`: funciona (se guardó cifrada).
4. `PUT /usuarios/{id}` sin `password` no la cambia. Con `"activo": false`, `ana` ya no puede iniciar sesión.
5. `PUT` sobre el propio admin con `"rol": "USER"` (o `"activo": false`) → 409.
6. `DELETE` del propio admin → 409. De `user` (tiene realizaciones en el seed) → 409. De `ana` → 204.
7. Con el token de `user` / `user1234`, cualquier endpoint de `/usuarios` → 403.
8. `./mvnw -B verify` termina en `BUILD SUCCESS`.

## Qué mirar con más atención

- **Tocan ficheros de otras HU, con un método cada uno** (se pueden revisar de un vistazo): `RealizacionRepository.existsByUsuarioId`, `FavoritoRepository.deleteByUsuarioId` y `TestRepository.quitarAutor` (este último es un `@Modifying` que pone `creadoPor = null`). Si alguien toca esos repositorios a la vez, el conflicto se resuelve conservando los dos lados.
- **Reglas de borrado:** el orden en `UsuarioService.eliminar` es: no ser uno mismo → no tener realizaciones → borrar favoritos → quitar autoría de sus tests → borrar el usuario, todo en una transacción. Solo `Favorito`, `Realizacion` y `Test.creadoPor` apuntan a `Usuario`, así que no queda ninguna FK sin tratar.
- **Un admin no puede quitarse a sí mismo** el rol ADMIN ni desactivarse (409), para no quedarse fuera de la aplicación.
- **Búsqueda con `translate`:** se ha probado con H2 (perfil dev). Está pensada para PostgreSQL igual que las de preguntas y tests, pero conviene confirmarlo en prod si se puede.
- **`existsByEmailAndIdNot`:** solo se añade si no existía ya en `UsuarioRepository` (si otra HU la trae, no se duplica).

## Decisiones y cosas pendientes

| Caso | Decisión |
|---|---|
| Username o email repetidos | 409 (son `unique` en la BD) |
| Crear sin contraseña | 400; al editar, vacía = no se cambia |
| Borrar un usuario con realizaciones | **409**: se perderían su historial y estadísticas. Para quitarle el acceso, desactivarlo (`activo = false`) con el PUT, igual que la baja de la HU-03 |
| Borrar un usuario sin realizaciones | 204; se borran sus favoritos y sus tests se quedan sin autor |
| Cambio de DTO | Ninguno: `UsuarioRequest` y `UsuarioResponse` ya existían |

Pendiente: esta PR no incluye tests unitarios nuevos; las reglas se han comprobado a mano contra la API con los pasos de arriba.

## Checklist

- [ ] El CI (job build) está en verde.
- [x] La PR va a `develop` y solo toca ficheros de mi HU (más un método en tres repositorios compartidos).
- [x] No cambia ningún DTO.
- [x] `docs/API.md` actualizado (filas en ✅ y regla del borrado).
- [x] Todos los endpoints llevan `@PreAuthorize("hasRole('ADMIN')")`.
- [x] Sin código comentado ni ficheros de mi máquina.
- [ ] He subido el log de la IA a `ia/molinahejav26-ops/HU-09_2026-12-18.md`.
