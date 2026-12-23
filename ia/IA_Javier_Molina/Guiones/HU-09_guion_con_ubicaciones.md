# HU-09 · Gestionar usuarios como administrador — guion de implementación (con ubicaciones)

**Issues:** opify-backend #12 y opify-frontend #12 · **Responsable:** `molinahejav26-ops`
**Pantallas:** A14 Usuarios, A15 Detalle, A16 Formulario crear/editar, A17 Diálogo de borrado

**Versión con ubicaciones:** cada bloque de código lleva encima una línea `📍 Dónde` con la ruta completa del fichero (desde la raíz de cada repo), si es **NUEVO** o **EDITAR**, y el punto exacto donde pegarlo. Al final tienes el **Apéndice** con cómo queda cada fichero completo del back, para comparar.

Este guion lleva todo el código, listo para copiar, y está pensado para seguirlo **paso a paso: un commit por cada punto de la checklist**. Está escrito sobre `develop` tal y como está ahora (con la HU-11 ya mergeada). El front se ha compilado y pasan sus tests; el back sigue las mismas convenciones que el resto del proyecto, pero hay que compilarlo con `./mvnw -B verify` antes de subir nada.

---

## 0. Antes de empezar

### Lo que ya existe (no hay que crearlo)
- **Back:** la entidad `Usuario` (con `activo`, `fechaAlta`, `ultimoAcceso`), `UsuarioRepository`, los DTO `UsuarioRequest` y `UsuarioResponse`, el bean `PasswordEncoder` (BCrypt), `UsuarioActual` (en `service/`) y las excepciones `ConflictoException` (409), `PeticionIncorrectaException` (400) y `EntidadNoEncontradaException` (404).
- **Front:** las interfaces `UsuarioResponse` y `UsuarioRequest` en `core/models/usuario.ts`, las rutas `/admin/usuarios...` (ahora cargan la página "Pendiente"), el `Paginador`, `ConfirmarBorrado`, `ErrorCampo` y `Avisos`.

**No hay que cambiar ningún DTO**, así que no hace falta tocar las interfaces del front.

### Decisiones de negocio
| Caso | Respuesta | Por qué |
|---|---|---|
| Username o email repetidos al crear o editar | **409** | Son `unique` en la BD. Al editar, el propio usuario no cuenta como repetido. |
| Crear sin contraseña | **400** | Al crear es obligatoria; al editar, vacía = no se cambia. |
| Contraseña | Se guarda cifrada con `PasswordEncoder` | Nunca en claro; `UsuarioResponse` nunca la devuelve. |
| Un admin se quita a sí mismo el rol ADMIN o se desactiva | **409** | Se quedaría fuera de la aplicación. |
| Un admin se borra a sí mismo | **409** | Lo pide la issue. |
| Borrar un usuario con realizaciones | **409** | Se perderían su historial y las estadísticas. Para quitarle el acceso, **desactivarlo** (`activo = false`) con el PUT, igual que la baja de la HU-03. |
| Borrar un usuario sin realizaciones | **204** | Se borran sus favoritos y los tests que creó se quedan sin autor (`creadoPor = null`). |
| Búsqueda | Sin distinguir mayúsculas ni tildes | Con `translate` en JPQL, como en preguntas y tests. |

### Ramas (desde `develop`)
```bash
cd ~/Desktop/OPIFY/opify-backend
git fetch
git switch -c feature/HU-09-gestion-usuarios origin/develop --no-track
```
```bash
cd ~/Desktop/OPIFY/opify-frontend
git fetch
git switch -c feature/HU-09-gestion-usuarios origin/develop --no-track
```
El `--no-track` evita que la rama quede enlazada con `develop` (así `git push` no intenta subir a `develop`). El primer push de cada rama se hace con `git push -u origin feature/HU-09-gestion-usuarios`.

---

---

## Mapa de ficheros (todo lo que vas a tocar)

Rutas desde la raíz de cada repo. **Back** = `opify-backend/`, **Front** = `opify-frontend/`.
Para abreviar, en el back `…/opify/` significa `src/main/java/com/salesianostriana/dam/opify/`.

### Back

| Paso | Fichero | Acción | Qué lleva |
|---|---|---|---|
| 1 | `…/opify/repository/UsuarioRepository.java` | **EDITAR** | 4 imports + consulta `buscar` |
| 1 | `…/opify/service/UsuarioService.java` | **NUEVO** | listado y detalle (`findAll`, `findById`, `buscar`) |
| 1 | `…/opify/controller/UsuarioController.java` | **NUEVO** | los dos `GET` |
| 1, 2, 3 | `docs/API.md` | **EDITAR** | filas de la tabla «Usuarios» + 1 viñeta al final |
| 2 | `…/opify/repository/UsuarioRepository.java` | **EDITAR** | `existsByUsernameAndIdNot` (+ `existsByEmailAndIdNot` si falta) |
| 2 | `…/opify/service/UsuarioService.java` | **EDITAR** | `crear`, `actualizar`, `limpiar` |
| 2 | `…/opify/controller/UsuarioController.java` | **EDITAR** | `POST` y `PUT` |
| 3 | `…/opify/repository/RealizacionRepository.java` | **EDITAR** | `existsByUsuarioId` |
| 3 | `…/opify/repository/FavoritoRepository.java` | **EDITAR** | `deleteByUsuarioId` |
| 3 | `…/opify/repository/TestRepository.java` | **EDITAR** | import `Modifying` + `quitarAutor` |
| 3 | `…/opify/service/UsuarioService.java` | **EDITAR** | `eliminar` |
| 3 | `…/opify/controller/UsuarioController.java` | **EDITAR** | `DELETE` |

### Front

| Paso | Fichero | Acción |
|---|---|---|
| 1 | `src/app/core/services/usuarios.ts` | **NUEVO** |
| 2 | `src/app/pages/admin/usuarios-admin/usuarios-admin.ts`, `.html`, `.scss` | **NUEVOS** (3 ficheros, carpeta nueva) |
| 3 | `src/app/pages/admin/detalle-usuario/detalle-usuario.ts`, `.html`, `.scss` | **NUEVOS** (3 ficheros, carpeta nueva) |
| 4 | `src/app/pages/admin/formulario-usuario/formulario-usuario.ts`, `.html`, `.scss` | **NUEVOS** (3 ficheros, carpeta nueva) |
| 5 | `src/app/app.routes.ts` | **EDITAR** (4 rutas) |

> **Importante:** `UsuarioService`, `UsuarioController` y `usuarios.ts` son nuevos, pero los tres pasos del back **vuelven a editar los mismos ficheros**. Cada vez que el guion dice «añadir», se indica entre qué dos cosas va, para que el fichero quede ordenado. Al final del back tienes cómo queda cada uno.

---

## BACK

Trabaja desde `opify-backend/` (la rama `feature/HU-09-gestion-usuarios` ya creada).

### Paso 1 · `GET /usuarios` paginado con búsqueda y `GET /usuarios/{id}`

**1.1 Consulta de búsqueda**

📍 **Dónde:** `src/main/java/com/salesianostriana/dam/opify/repository/UsuarioRepository.java` · **EDITAR** (el fichero ya existe).

a) **Imports.** Añade estas cuatro líneas junto a los `import` que ya hay, en la parte de arriba del fichero (el orden da igual):

```java
import com.salesianostriana.dam.opify.model.Rol;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
```

b) **Método.** Pega este bloque **dentro** del `interface`, justo **debajo** de `boolean existsByEmail(String email);` y **encima** de la `}` final:

```java
    /**
     * A14: búsqueda en username, nombre, apellidos y email, sin distinguir mayúsculas
     * ni tildes (translate vale en H2 y PostgreSQL). Texto vacío = todos. rol null = todos.
     */
    @Query("""
            select u from Usuario u
            where (:rol is null or u.rol = :rol)
              and (translate(lower(u.username), 'áéíóúàèìòùü', 'aeiouaeiouu')
                       like concat('%', translate(lower(:texto), 'áéíóúàèìòùü', 'aeiouaeiouu'), '%')
                   or translate(lower(u.nombre), 'áéíóúàèìòùü', 'aeiouaeiouu')
                       like concat('%', translate(lower(:texto), 'áéíóúàèìòùü', 'aeiouaeiouu'), '%')
                   or translate(lower(coalesce(u.apellidos, '')), 'áéíóúàèìòùü', 'aeiouaeiouu')
                       like concat('%', translate(lower(:texto), 'áéíóúàèìòùü', 'aeiouaeiouu'), '%')
                   or lower(u.email) like concat('%', lower(:texto), '%'))
            """)
    Page<Usuario> buscar(String texto, Rol rol, Pageable pageable);
```

**1.2 Servicio**

📍 **Dónde:** `src/main/java/com/salesianostriana/dam/opify/service/UsuarioService.java` · **NUEVO**. Crea el fichero en la misma carpeta que `UsuarioActual.java` y pega **todo** el bloque (lleva ya los imports).

```java
package com.salesianostriana.dam.opify.service;

import com.salesianostriana.dam.opify.dto.common.PageResponse;
import com.salesianostriana.dam.opify.dto.usuario.UsuarioRequest;
import com.salesianostriana.dam.opify.dto.usuario.UsuarioResponse;
import com.salesianostriana.dam.opify.error.ConflictoException;
import com.salesianostriana.dam.opify.error.EntidadNoEncontradaException;
import com.salesianostriana.dam.opify.error.PeticionIncorrectaException;
import com.salesianostriana.dam.opify.model.Rol;
import com.salesianostriana.dam.opify.model.Usuario;
import com.salesianostriana.dam.opify.repository.FavoritoRepository;
import com.salesianostriana.dam.opify.repository.RealizacionRepository;
import com.salesianostriana.dam.opify.repository.TestRepository;
import com.salesianostriana.dam.opify.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Gestión de usuarios por el ADMIN (A14–A17). */
@Service
@RequiredArgsConstructor
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final RealizacionRepository realizacionRepository;
    private final FavoritoRepository favoritoRepository;
    private final TestRepository testRepository;
    private final PasswordEncoder passwordEncoder;
    private final UsuarioActual usuarioActual;

    /** A14: listado con búsqueda (sin distinguir mayúsculas ni tildes) y filtro por rol. */
    @Transactional(readOnly = true)
    public PageResponse<UsuarioResponse> findAll(String q, Rol rol, Pageable pageable) {
        String texto = q == null ? "" : q.strip();
        return PageResponse.of(usuarioRepository.buscar(texto, rol, pageable), UsuarioResponse::of);
    }

    /** A15 */
    @Transactional(readOnly = true)
    public UsuarioResponse findById(Long id) {
        return UsuarioResponse.of(buscar(id));
    }

    private Usuario buscar(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new EntidadNoEncontradaException("usuario", id));
    }

}
```

> Lleva ya todos los imports y dependencias del servicio completo; los que aún no se usan se usarán en los pasos 2 y 3. Mientras no los uses, el IDE los marcará en gris: no es un error.

**1.3 Controller**

📍 **Dónde:** `src/main/java/com/salesianostriana/dam/opify/controller/UsuarioController.java` · **NUEVO**. Crea el fichero en la carpeta `controller/` (junto a `EtiquetaController.java`) y pega **todo** el bloque.

```java
package com.salesianostriana.dam.opify.controller;

import com.salesianostriana.dam.opify.dto.common.PageResponse;
import com.salesianostriana.dam.opify.dto.usuario.UsuarioRequest;
import com.salesianostriana.dam.opify.dto.usuario.UsuarioResponse;
import com.salesianostriana.dam.opify.model.Rol;
import com.salesianostriana.dam.opify.service.UsuarioService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/** Gestión de usuarios (A14–A17). Todo solo para ADMIN. */
@RestController
@RequestMapping("/usuarios")
@RequiredArgsConstructor
public class UsuarioController {

    private final UsuarioService usuarioService;

    /** GET /usuarios?q=&rol=&page=0&size=10&sort=fechaAlta,desc */
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public PageResponse<UsuarioResponse> findAll(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Rol rol,
            @PageableDefault(size = 10, sort = "fechaAlta", direction = Sort.Direction.DESC) Pageable pageable) {
        return usuarioService.findAll(q, rol, pageable);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public UsuarioResponse findById(@PathVariable Long id) {
        return usuarioService.findById(id);
    }
}
```

**1.4 Contrato**

📍 **Dónde:** `docs/API.md` · **EDITAR**. Busca la tabla bajo el título `## Usuarios (gestión ADMIN)`. **Sustituye las dos filas** `⬜ GET /usuarios` y `⬜ GET /usuarios/{id}` (son las dos primeras filas de la tabla) por estas dos:

```markdown
| ✅ | GET | `/usuarios?q=&rol=` | ADMIN | – | `PageResponse<UsuarioResponse>`; `q` busca en username, nombre, apellidos y email sin distinguir mayúsculas ni tildes; `rol` = USER o ADMIN | A14 |
| ✅ | GET | `/usuarios/{id}` | ADMIN | – | `UsuarioResponse` (404 si no existe) | A15 |
```

**Commit** (desde `opify-backend/`):

```bash
git add src docs/API.md
git commit -m "feat: GET /usuarios paginado con búsqueda y GET /usuarios/{id}"
git push -u origin feature/HU-09-gestion-usuarios
```

### Paso 2 · `POST` y `PUT /usuarios` (contraseña cifrada, 409 si hay duplicados)

**2.1 Comprobaciones de duplicados**

📍 **Dónde:** `src/main/java/com/salesianostriana/dam/opify/repository/UsuarioRepository.java` · **EDITAR**. Pega **dentro** del `interface`, **debajo** de `existsByEmail(...)` y **encima** de la consulta `buscar` del paso 1 (o de la `}` final si prefieres dejarlo al final).

```java
    /** ¿Lo usa OTRO usuario? Al editar, el username propio no cuenta como repetido. */
    boolean existsByUsernameAndIdNot(String username, Long id);
```

> ⚠️ **Comprueba antes si `existsByEmailAndIdNot` ya existe.** El guion original dice que sí (la trae la HU-03 al perfil). En la copia de `develop` que he revisado **no estaba**. Mira en tu fichero:
>
> ```bash
> grep -n "existsByEmailAndIdNot" src/main/java/com/salesianostriana/dam/opify/repository/UsuarioRepository.java
> ```
>
> - **Si sale una línea:** ya la tienes, no hagas nada más.
> - **Si no sale nada:** añade también esta debajo de `existsByUsernameAndIdNot`. Si la duplicas, el código no compila (`method is already defined`).
>
> ```java
>     /** Igual con el email: el propio usuario no cuenta como repetido. */
>     boolean existsByEmailAndIdNot(String email, Long id);
> ```

**2.2 Servicio · `crear` y `actualizar`**

📍 **Dónde:** `src/main/java/com/salesianostriana/dam/opify/service/UsuarioService.java` · **EDITAR**. Pega estos **dos métodos** dentro de la clase, **entre** el método `findById(...)` y el método privado `buscar(Long id)`:

```java
    /**
     * A16 (crear). La contraseña es obligatoria al crear y se guarda cifrada.
     * @throws ConflictoException (409) si el username o el email ya existen
     */
    @Transactional
    public UsuarioResponse crear(UsuarioRequest request) {
        if (request.password() == null || request.password().isBlank()) {
            throw new PeticionIncorrectaException("La contraseña es obligatoria al crear un usuario");
        }
        String username = request.username().strip();
        String email = request.email().strip();
        if (usuarioRepository.existsByUsername(username)) {
            throw new ConflictoException("Ya existe un usuario con ese nombre de usuario");
        }
        if (usuarioRepository.existsByEmail(email)) {
            throw new ConflictoException("Ya existe un usuario con ese email");
        }

        Usuario usuario = Usuario.builder()
                .nombre(request.nombre().strip())
                .apellidos(limpiar(request.apellidos()))
                .username(username)
                .email(email)
                .password(passwordEncoder.encode(request.password()))
                .rol(request.rol())
                .activo(request.activo())
                .build();
        return UsuarioResponse.of(usuarioRepository.save(usuario));
    }

    /**
     * A16 (editar). Sin password (null o vacía) no se cambia.
     * Un admin no puede quitarse a sí mismo el rol ADMIN ni desactivarse: se quedaría fuera.
     */
    @Transactional
    public UsuarioResponse actualizar(Long id, UsuarioRequest request) {
        Usuario usuario = buscar(id);
        boolean esUnoMismo = usuario.getId().equals(usuarioActual.get().getId());
        if (esUnoMismo && (request.rol() != Rol.ADMIN || !request.activo())) {
            throw new ConflictoException("No puedes quitarte el rol de administrador ni desactivar tu propia cuenta");
        }

        String username = request.username().strip();
        String email = request.email().strip();
        if (usuarioRepository.existsByUsernameAndIdNot(username, id)) {
            throw new ConflictoException("Ya existe un usuario con ese nombre de usuario");
        }
        if (usuarioRepository.existsByEmailAndIdNot(email, id)) {
            throw new ConflictoException("Ya existe un usuario con ese email");
        }

        usuario.setNombre(request.nombre().strip());
        usuario.setApellidos(limpiar(request.apellidos()));
        usuario.setUsername(username);
        usuario.setEmail(email);
        usuario.setRol(request.rol());
        usuario.setActivo(request.activo());
        if (request.password() != null && !request.password().isBlank()) {
            usuario.setPassword(passwordEncoder.encode(request.password()));
        }
        // Entidad gestionada: los cambios se guardan solos al terminar la transacción
        return UsuarioResponse.of(usuario);
    }
```

📍 **Dónde:** mismo fichero. El método `limpiar` va **al final de la clase**, **debajo** de `buscar(Long id)` y **encima** de la `}` que cierra la clase:

```java
    /** "  " o null -> null; si no, sin espacios al principio ni al final. */
    private String limpiar(String texto) {
        return texto == null || texto.isBlank() ? null : texto.strip();
    }
```

**2.3 Controller · `POST` y `PUT`**

📍 **Dónde:** `src/main/java/com/salesianostriana/dam/opify/controller/UsuarioController.java` · **EDITAR**. Pega **dentro** de la clase, **debajo** del método `findById(...)` y **encima** de la `}` final:

```java
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public UsuarioResponse crear(@Valid @RequestBody UsuarioRequest request) {
        return usuarioService.crear(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public UsuarioResponse actualizar(@PathVariable Long id, @Valid @RequestBody UsuarioRequest request) {
        return usuarioService.actualizar(id, request);
    }
```

**2.4 Contrato**

📍 **Dónde:** `docs/API.md` · **EDITAR**. En la tabla «Usuarios (gestión ADMIN)», **sustituye las filas** `⬜ POST /usuarios` y `⬜ PUT /usuarios/{id}` por:

```markdown
| ✅ | POST | `/usuarios` | ADMIN | `UsuarioRequest` | 201 `UsuarioResponse` (400 sin contraseña; 409 si el username o el email ya existen) | A16 |
| ✅ | PUT | `/usuarios/{id}` | ADMIN | `UsuarioRequest` | `UsuarioResponse` (password vacía = no se cambia; 409 por duplicados o si el admin se quita su rol o se desactiva) | A16 |
```

**Commit** (desde `opify-backend/`):

```bash
git add src docs/API.md
git commit -m "feat: POST y PUT /usuarios con contraseña cifrada y 409 por duplicados"
git push
```

### Paso 3 · `DELETE /usuarios/{id}` (un admin no puede borrarse a sí mismo)

**3.1 Tres repositorios** (cada uno es un fichero distinto, en `src/main/java/com/salesianostriana/dam/opify/repository/`)

📍 **Dónde:** `…/repository/RealizacionRepository.java` · **EDITAR**. **Debajo** de `boolean existsByTestId(Long testId);` y **encima** de la `}` final:

```java
    boolean existsByUsuarioId(Long usuarioId);
```

📍 **Dónde:** `…/repository/FavoritoRepository.java` · **EDITAR**. **Debajo** de `existsByUsuarioIdAndTestId(...)` y **encima** de la `}` final:

```java
    /** Al borrar un usuario, sus favoritos sobran. */
    void deleteByUsuarioId(Long usuarioId);
```

📍 **Dónde:** `…/repository/TestRepository.java` · **EDITAR**.

a) **Import.** Añade esta línea con los demás `import` de arriba (`Query` ya está importado):

```java
import org.springframework.data.jpa.repository.Modifying;
```

b) **Método.** Pégalo al **final del interface**, **encima** de la `}` final (después del último método que haya, p. ej. `findDetalleById`):

```java
    /** Al borrar un usuario, los tests que creó se quedan sin autor (creadoPor admite null). */
    @Modifying
    @Query("update Test t set t.creadoPor = null where t.creadoPor.id = :usuarioId")
    void quitarAutor(Long usuarioId);
```

**3.2 Servicio · `eliminar`**

📍 **Dónde:** `src/main/java/com/salesianostriana/dam/opify/service/UsuarioService.java` · **EDITAR**. Pega **entre** el método `actualizar(...)` (el del paso 2) y el método privado `buscar(Long id)`:

```java
    /**
     * A17. Reglas:
     *  - Un admin no puede borrarse a sí mismo (409).
     *  - Si tiene realizaciones, 409: se perderían su historial y las estadísticas.
     *    Para quitarle el acceso, desactivarlo (activo = false) con el PUT.
     *  - Si no, se borran sus favoritos y los tests que creó se quedan sin autor.
     */
    @Transactional
    public void eliminar(Long id) {
        Usuario usuario = buscar(id);
        if (usuario.getId().equals(usuarioActual.get().getId())) {
            throw new ConflictoException("Un administrador no puede borrarse a sí mismo");
        }
        if (realizacionRepository.existsByUsuarioId(id)) {
            throw new ConflictoException("El usuario tiene realizaciones: desactívalo en vez de borrarlo");
        }
        favoritoRepository.deleteByUsuarioId(id);
        testRepository.quitarAutor(id);
        usuarioRepository.delete(usuario);
    }
```

**3.3 Controller · `DELETE`**

📍 **Dónde:** `src/main/java/com/salesianostriana/dam/opify/controller/UsuarioController.java` · **EDITAR**. Pega **debajo** del método `actualizar(...)` (el `PUT`) y **encima** de la `}` final:

```java
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void eliminar(@PathVariable Long id) {
        usuarioService.eliminar(id);
    }
```

**3.4 Contrato y reglas de negocio**

📍 **Dónde:** `docs/API.md` · **EDITAR**, **en dos sitios**:

a) En la tabla «Usuarios (gestión ADMIN)», **sustituye la fila** `⬜ DELETE /usuarios/{id}` por:

```markdown
| ✅ | DELETE | `/usuarios/{id}` | ADMIN | – | 204 (409 si es uno mismo o si tiene realizaciones: entonces, desactivarlo con el PUT) | A17 |
```

b) Más abajo, en la sección `## Reglas de negocio que hay que decidir al implementar`, **añade esta viñeta al final de la lista** (debajo de la de «Baja de cuenta (U10)»):

```markdown
- **Borrar un usuario (A17)**: decidido en la HU-09 → 409 si es uno mismo o si tiene realizaciones (para quitarle el acceso, `activo = false`); si no, se borran sus favoritos y sus tests se quedan sin autor.
```

**Compilar y commit** (desde `opify-backend/`):

```bash
./mvnw -B verify
git add src docs/API.md
git commit -m "feat: DELETE /usuarios/{id} sin poder borrarse a uno mismo"
git push
```

### Probar el back con Postman
1. `POST http://localhost:8080/auth/login` con `admin` / `admin1234` → token en *Authorization → Bearer Token*.
2. `GET /usuarios` → página de usuarios. `GET /usuarios?q=lucia` y `GET /usuarios?rol=ADMIN` → filtrados. Una búsqueda sin tilde encuentra nombres con tilde.
3. `POST /usuarios` con:
   ```json
   { "nombre": "Ana", "apellidos": "García", "username": "ana", "email": "ana@opify.es",
     "password": "ana12345", "rol": "USER", "activo": true }
   ```
   → 201. Repetirlo → 409. Sin `password` → 400. Con `password` de menos de 8 caracteres → 400.
4. Hacer login con `ana` / `ana12345` para comprobar que la contraseña se guardó cifrada y funciona.
5. `PUT /usuarios/{id}` sin `password` → no la cambia. Con `"activo": false` → `ana` ya no puede iniciar sesión.
6. `PUT` sobre el propio admin con `"rol": "USER"` → 409.
7. `DELETE` del propio admin → 409. De `user` (tiene realizaciones del DataSeed) → 409. De `ana` → 204.
8. Con el token de `user` / `user1234`, cualquier endpoint de `/usuarios` → 403.

---

## Apéndice · Cómo queda cada fichero del back al terminar

Para comparar si te pierdes. Son los mismos bloques de arriba, ya colocados en su sitio.

### `repository/UsuarioRepository.java` (completo)

Orden de arriba abajo: imports → los tres métodos que ya había → `existsByUsernameAndIdNot` y `existsByEmailAndIdNot` (esta última, solo si no la tenías) → la consulta `buscar` con su `@Query`.

```java
package com.salesianostriana.dam.opify.repository;

import com.salesianostriana.dam.opify.model.Rol;
import com.salesianostriana.dam.opify.model.Usuario;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    Optional<Usuario> findByUsername(String username);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);

    /** ¿Lo usa OTRO usuario? Al editar, el username propio no cuenta como repetido. */
    boolean existsByUsernameAndIdNot(String username, Long id);

    /** Igual con el email: el propio usuario no cuenta como repetido (si ya la tienes de la HU-03, no la repitas). */
    boolean existsByEmailAndIdNot(String email, Long id);

    /**
     * A14: búsqueda en username, nombre, apellidos y email, sin distinguir mayúsculas
     * ni tildes (translate vale en H2 y PostgreSQL). Texto vacío = todos. rol null = todos.
     */
    @Query("""
            select u from Usuario u
            where (:rol is null or u.rol = :rol)
              and (translate(lower(u.username), 'áéíóúàèìòùü', 'aeiouaeiouu')
                       like concat('%', translate(lower(:texto), 'áéíóúàèìòùü', 'aeiouaeiouu'), '%')
                   or translate(lower(u.nombre), 'áéíóúàèìòùü', 'aeiouaeiouu')
                       like concat('%', translate(lower(:texto), 'áéíóúàèìòùü', 'aeiouaeiouu'), '%')
                   or translate(lower(coalesce(u.apellidos, '')), 'áéíóúàèìòùü', 'aeiouaeiouu')
                       like concat('%', translate(lower(:texto), 'áéíóúàèìòùü', 'aeiouaeiouu'), '%')
                   or lower(u.email) like concat('%', lower(:texto), '%'))
            """)
    Page<Usuario> buscar(String texto, Rol rol, Pageable pageable);
}
```

### `service/UsuarioService.java` (completo)

Orden de los métodos: `findAll` → `findById` → `crear` → `actualizar` → `eliminar` → `buscar` → `limpiar`.

```java
package com.salesianostriana.dam.opify.service;

import com.salesianostriana.dam.opify.dto.common.PageResponse;
import com.salesianostriana.dam.opify.dto.usuario.UsuarioRequest;
import com.salesianostriana.dam.opify.dto.usuario.UsuarioResponse;
import com.salesianostriana.dam.opify.error.ConflictoException;
import com.salesianostriana.dam.opify.error.EntidadNoEncontradaException;
import com.salesianostriana.dam.opify.error.PeticionIncorrectaException;
import com.salesianostriana.dam.opify.model.Rol;
import com.salesianostriana.dam.opify.model.Usuario;
import com.salesianostriana.dam.opify.repository.FavoritoRepository;
import com.salesianostriana.dam.opify.repository.RealizacionRepository;
import com.salesianostriana.dam.opify.repository.TestRepository;
import com.salesianostriana.dam.opify.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Gestión de usuarios por el ADMIN (A14–A17). */
@Service
@RequiredArgsConstructor
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final RealizacionRepository realizacionRepository;
    private final FavoritoRepository favoritoRepository;
    private final TestRepository testRepository;
    private final PasswordEncoder passwordEncoder;
    private final UsuarioActual usuarioActual;

    /** A14: listado con búsqueda (sin distinguir mayúsculas ni tildes) y filtro por rol. */
    @Transactional(readOnly = true)
    public PageResponse<UsuarioResponse> findAll(String q, Rol rol, Pageable pageable) {
        String texto = q == null ? "" : q.strip();
        return PageResponse.of(usuarioRepository.buscar(texto, rol, pageable), UsuarioResponse::of);
    }

    /** A15 */
    @Transactional(readOnly = true)
    public UsuarioResponse findById(Long id) {
        return UsuarioResponse.of(buscar(id));
    }

    /**
     * A16 (crear). La contraseña es obligatoria al crear y se guarda cifrada.
     * @throws ConflictoException (409) si el username o el email ya existen
     */
    @Transactional
    public UsuarioResponse crear(UsuarioRequest request) {
        if (request.password() == null || request.password().isBlank()) {
            throw new PeticionIncorrectaException("La contraseña es obligatoria al crear un usuario");
        }
        String username = request.username().strip();
        String email = request.email().strip();
        if (usuarioRepository.existsByUsername(username)) {
            throw new ConflictoException("Ya existe un usuario con ese nombre de usuario");
        }
        if (usuarioRepository.existsByEmail(email)) {
            throw new ConflictoException("Ya existe un usuario con ese email");
        }

        Usuario usuario = Usuario.builder()
                .nombre(request.nombre().strip())
                .apellidos(limpiar(request.apellidos()))
                .username(username)
                .email(email)
                .password(passwordEncoder.encode(request.password()))
                .rol(request.rol())
                .activo(request.activo())
                .build();
        return UsuarioResponse.of(usuarioRepository.save(usuario));
    }

    /**
     * A16 (editar). Sin password (null o vacía) no se cambia.
     * Un admin no puede quitarse a sí mismo el rol ADMIN ni desactivarse: se quedaría fuera.
     */
    @Transactional
    public UsuarioResponse actualizar(Long id, UsuarioRequest request) {
        Usuario usuario = buscar(id);
        boolean esUnoMismo = usuario.getId().equals(usuarioActual.get().getId());
        if (esUnoMismo && (request.rol() != Rol.ADMIN || !request.activo())) {
            throw new ConflictoException("No puedes quitarte el rol de administrador ni desactivar tu propia cuenta");
        }

        String username = request.username().strip();
        String email = request.email().strip();
        if (usuarioRepository.existsByUsernameAndIdNot(username, id)) {
            throw new ConflictoException("Ya existe un usuario con ese nombre de usuario");
        }
        if (usuarioRepository.existsByEmailAndIdNot(email, id)) {
            throw new ConflictoException("Ya existe un usuario con ese email");
        }

        usuario.setNombre(request.nombre().strip());
        usuario.setApellidos(limpiar(request.apellidos()));
        usuario.setUsername(username);
        usuario.setEmail(email);
        usuario.setRol(request.rol());
        usuario.setActivo(request.activo());
        if (request.password() != null && !request.password().isBlank()) {
            usuario.setPassword(passwordEncoder.encode(request.password()));
        }
        // Entidad gestionada: los cambios se guardan solos al terminar la transacción
        return UsuarioResponse.of(usuario);
    }

    /**
     * A17. Reglas:
     *  - Un admin no puede borrarse a sí mismo (409).
     *  - Si tiene realizaciones, 409: se perderían su historial y las estadísticas.
     *    Para quitarle el acceso, desactivarlo (activo = false) con el PUT.
     *  - Si no, se borran sus favoritos y los tests que creó se quedan sin autor.
     */
    @Transactional
    public void eliminar(Long id) {
        Usuario usuario = buscar(id);
        if (usuario.getId().equals(usuarioActual.get().getId())) {
            throw new ConflictoException("Un administrador no puede borrarse a sí mismo");
        }
        if (realizacionRepository.existsByUsuarioId(id)) {
            throw new ConflictoException("El usuario tiene realizaciones: desactívalo en vez de borrarlo");
        }
        favoritoRepository.deleteByUsuarioId(id);
        testRepository.quitarAutor(id);
        usuarioRepository.delete(usuario);
    }

    private Usuario buscar(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new EntidadNoEncontradaException("usuario", id));
    }

    /** "  " o null -> null; si no, sin espacios al principio ni al final. */
    private String limpiar(String texto) {
        return texto == null || texto.isBlank() ? null : texto.strip();
    }
}
```

### `controller/UsuarioController.java` (completo)

Orden de los métodos: `findAll` → `findById` → `crear` (POST) → `actualizar` (PUT) → `eliminar` (DELETE).

```java
package com.salesianostriana.dam.opify.controller;

import com.salesianostriana.dam.opify.dto.common.PageResponse;
import com.salesianostriana.dam.opify.dto.usuario.UsuarioRequest;
import com.salesianostriana.dam.opify.dto.usuario.UsuarioResponse;
import com.salesianostriana.dam.opify.model.Rol;
import com.salesianostriana.dam.opify.service.UsuarioService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/** Gestión de usuarios (A14–A17). Todo solo para ADMIN. */
@RestController
@RequestMapping("/usuarios")
@RequiredArgsConstructor
public class UsuarioController {

    private final UsuarioService usuarioService;

    /** GET /usuarios?q=&rol=&page=0&size=10&sort=fechaAlta,desc */
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public PageResponse<UsuarioResponse> findAll(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Rol rol,
            @PageableDefault(size = 10, sort = "fechaAlta", direction = Sort.Direction.DESC) Pageable pageable) {
        return usuarioService.findAll(q, rol, pageable);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public UsuarioResponse findById(@PathVariable Long id) {
        return usuarioService.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public UsuarioResponse crear(@Valid @RequestBody UsuarioRequest request) {
        return usuarioService.crear(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public UsuarioResponse actualizar(@PathVariable Long id, @Valid @RequestBody UsuarioRequest request) {
        return usuarioService.actualizar(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void eliminar(@PathVariable Long id) {
        usuarioService.eliminar(id);
    }
}
```

---

## FRONT

Trabaja desde `opify-frontend/` (rama `feature/HU-09-gestion-usuarios`). Todas las rutas son desde `src/app/`.

Una sola tarea en la checklist → un commit. Las carpetas de las pantallas **no existen**: crea cada carpeta y dentro sus tres ficheros (`.ts`, `.html`, `.scss`) con **exactamente ese nombre** (el `.ts` los referencia con `templateUrl` y `styleUrl`).

### Paso 1 · Service `Usuarios`

📍 **Dónde:** `src/app/core/services/usuarios.ts` · **NUEVO**. Va en la misma carpeta que `estadisticas.ts`, `tests.ts`, etc. **No** hay que tocar `core/models`: `UsuarioResponse` y `UsuarioRequest` ya existen en `core/models/usuario.ts`.

```ts
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse, Rol, UsuarioRequest, UsuarioResponse } from '../models';

/** Llamadas a la API de gestión de usuarios (A14–A17). Solo ADMIN. */
@Injectable({ providedIn: 'root' })
export class Usuarios {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/usuarios`;

  /** A14: una página de usuarios. Texto y rol son opcionales: vacíos no se envían. */
  listar(page: number, q: string, rol: Rol | null): Observable<PageResponse<UsuarioResponse>> {
    let params = new HttpParams().set('page', page);
    if (q) {
      params = params.set('q', q);
    }
    if (rol) {
      params = params.set('rol', rol);
    }
    return this.http.get<PageResponse<UsuarioResponse>>(this.url, { params });
  }

  /** A15 y A16 (editar). */
  obtener(id: number): Observable<UsuarioResponse> {
    return this.http.get<UsuarioResponse>(`${this.url}/${id}`);
  }

  /** A16 (crear). 201 con el usuario; 409 si el username o el email ya existen. */
  crear(usuario: UsuarioRequest): Observable<UsuarioResponse> {
    return this.http.post<UsuarioResponse>(this.url, usuario);
  }

  /** A16 (editar). Sin password = no se cambia. */
  editar(id: number, usuario: UsuarioRequest): Observable<UsuarioResponse> {
    return this.http.put<UsuarioResponse>(`${this.url}/${id}`, usuario);
  }

  /** A17. 204, o 409 si es uno mismo o si tiene realizaciones. */
  borrar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
```

### Paso 2 · A14 Usuarios y A17 diálogo de borrado

Mismo estilo que la pantalla A2 de tests (buscador con lupa, desplegable, tabla en tarjeta, iconos de acción y paginador al pie). El borrado (A17) usa el diálogo común `ConfirmarBorrado`: **no hay que crear ningún componente de diálogo**, está en `shared/confirmar-borrado/`.

📍 **Dónde:** carpeta nueva `src/app/pages/admin/usuarios-admin/` con tres ficheros **NUEVOS**:

`src/app/pages/admin/usuarios-admin/usuarios-admin.ts`
```ts
import { DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideChevronDown,
  LucideEye,
  LucidePencil,
  LucidePlus,
  LucideSearch,
  LucideTrash2,
} from '@lucide/angular';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { PageResponse, Rol, UsuarioResponse } from '../../../core/models';
import { Usuarios } from '../../../core/services/usuarios';
import { ConfirmarBorrado } from '../../../shared/confirmar-borrado/confirmar-borrado';
import { Paginador } from '../../../shared/paginador/paginador';

/** A14: usuarios, con búsqueda y filtro por rol. A17 (borrar) se abre desde aquí. */
@Component({
  selector: 'app-usuarios-admin',
  imports: [
    RouterLink,
    DatePipe,
    Paginador,
    LucideChevronDown,
    LucideEye,
    LucidePencil,
    LucidePlus,
    LucideSearch,
    LucideTrash2,
  ],
  templateUrl: './usuarios-admin.html',
  styleUrl: './usuarios-admin.scss',
})
export class UsuariosAdmin implements OnInit, OnDestroy {
  private readonly usuarios = inject(Usuarios);
  private readonly avisos = inject(Avisos);
  private readonly confirmar = inject(ConfirmarBorrado);

  readonly pagina = signal<PageResponse<UsuarioResponse> | null>(null);

  private texto = '';
  private rol: Rol | null = null;
  private esperaBusqueda?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.cargar(0);
  }

  ngOnDestroy(): void {
    clearTimeout(this.esperaBusqueda);
  }

  cargar(numeroPagina: number): void {
    this.usuarios.listar(numeroPagina, this.texto, this.rol).subscribe({
      next: (respuesta) => this.pagina.set(respuesta),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  /** Filtra mientras se escribe, esperando a que se pare 300 ms. */
  buscar(texto: string): void {
    clearTimeout(this.esperaBusqueda);
    this.esperaBusqueda = setTimeout(() => {
      this.texto = texto.trim();
      this.cargar(0);
    }, 300);
  }

  filtrarPorRol(valor: string): void {
    this.rol = valor ? (valor as Rol) : null;
    this.cargar(0);
  }

  /** "Ana García" -> "AG", para el avatar. */
  iniciales(u: UsuarioResponse): string {
    return `${u.nombre.charAt(0)}${u.apellidos?.charAt(0) ?? ''}`.toUpperCase();
  }

  /** A17: diálogo de confirmación y borrado. */
  borrar(u: UsuarioResponse): void {
    this.confirmar
      .abrir({
        titulo: `¿Eliminar a ${u.username}?`,
        mensaje: 'Se borrarán también sus favoritos. Esta acción no se puede deshacer.',
      })
      .subscribe((confirmado) => {
        if (!confirmado) {
          return;
        }
        this.usuarios.borrar(u.id).subscribe({
          next: () => {
            this.avisos.mostrar('Usuario eliminado', 'exito');
            const p = this.pagina();
            const pagina = p && p.content.length === 1 && p.page > 0 ? p.page - 1 : (p?.page ?? 0);
            this.cargar(pagina);
          },
          // 409: es uno mismo o tiene realizaciones (entonces, desactivarlo)
          error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
        });
      });
  }
}
```

`src/app/pages/admin/usuarios-admin/usuarios-admin.html`
```html
<section class="usuarios">
  <header class="usuarios__cabecera">
    <div>
      <h1>Usuarios</h1>
      <p class="texto-secundario">Da de alta, edita y borra las cuentas de la aplicación</p>
    </div>
    <a class="btn btn--primario usuarios__nuevo" routerLink="nuevo">
      <svg lucidePlus [size]="16"></svg>
      Nuevo usuario
    </a>
  </header>

  <div class="usuarios__filtros">
    <div class="usuarios__buscador">
      <svg lucideSearch [size]="16"></svg>
      <input
        type="search"
        placeholder="Buscar por nombre, usuario o email…"
        aria-label="Buscar por nombre, usuario o email"
        (input)="buscar($any($event.target).value)"
      />
    </div>

    <div class="usuarios__desplegable">
      <select aria-label="Filtrar por rol" (change)="filtrarPorRol($any($event.target).value)">
        <option value="">Rol: Todos</option>
        <option value="USER">Rol: Usuario</option>
        <option value="ADMIN">Rol: Administrador</option>
      </select>
      <svg lucideChevronDown [size]="16"></svg>
    </div>
  </div>

  @if (pagina(); as p) {
    <div class="usuarios__tarjeta">
      <table class="usuarios__tabla">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Usuario</th>
            <th>Email</th>
            <th>Rol</th>
            <th>Estado</th>
            <th>Alta</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          @for (u of p.content; track u.id) {
            <tr>
              <td>
                <div class="usuarios__nombre">
                  <span class="usuarios__avatar" aria-hidden="true">{{ iniciales(u) }}</span>
                  {{ u.nombre }} {{ u.apellidos }}
                </div>
              </td>
              <td>{{ u.username }}</td>
              <td>{{ u.email }}</td>
              <td>
                @if (u.rol === 'ADMIN') {
                  <span class="badge badge--azul">Administrador</span>
                } @else {
                  <span class="badge badge--gris">Usuario</span>
                }
              </td>
              <td>
                @if (u.activo) {
                  <span class="badge badge--verde">Activo</span>
                } @else {
                  <span class="badge badge--rojo">De baja</span>
                }
              </td>
              <td>{{ u.fechaAlta | date: 'dd/MM/yyyy' }}</td>
              <td>
                <div class="usuarios__acciones">
                  <a class="btn-icono" [routerLink]="[u.id]" aria-label="Ver usuario" title="Ver">
                    <svg lucideEye [size]="16"></svg>
                  </a>
                  <a
                    class="btn-icono"
                    [routerLink]="[u.id, 'editar']"
                    aria-label="Editar usuario"
                    title="Editar"
                  >
                    <svg lucidePencil [size]="16"></svg>
                  </a>
                  <button
                    type="button"
                    class="btn-icono btn-icono--peligro"
                    aria-label="Eliminar usuario"
                    title="Eliminar"
                    (click)="borrar(u)"
                  >
                    <svg lucideTrash2 [size]="16"></svg>
                  </button>
                </div>
              </td>
            </tr>
          } @empty {
            <tr>
              <td colspan="7" class="texto-secundario usuarios__vacio">
                No hay usuarios con estos filtros.
              </td>
            </tr>
          }
        </tbody>
      </table>

      <app-paginador [pagina]="p" etiqueta="usuarios" (cambioPagina)="cargar($event)" />
    </div>
  }
</section>
```

`src/app/pages/admin/usuarios-admin/usuarios-admin.scss`
```scss
// Mismo estilo que A2 (tests-admin)
.usuarios {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);

  &__cabecera {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: var(--space-4);

    p {
      margin-top: var(--space-1);
    }
  }

  &__nuevo {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
  }

  // ---------- Filtros ----------
  &__filtros {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
  }

  &__buscador,
  &__desplegable {
    position: relative;
    display: flex;
    align-items: center;

    input,
    select {
      height: 40px;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      background: var(--color-surface);
      color: var(--color-text);
      font: var(--font-body);

      &:focus {
        outline: none;
        border-color: var(--color-primary);
        box-shadow: var(--focus-ring);
      }
    }

    svg {
      position: absolute;
      pointer-events: none;
      color: var(--color-text-muted);
    }
  }

  &__buscador {
    flex: 0 1 292px;

    input {
      width: 100%;
      padding: 0 var(--space-3) 0 36px; // hueco para la lupa

      &::placeholder {
        color: var(--color-text-muted);
      }
    }

    svg {
      left: var(--space-3);
    }
  }

  &__desplegable {
    select {
      appearance: none; // quitamos la flecha del navegador y ponemos la de Lucide
      padding: 0 36px 0 var(--space-3);
      cursor: pointer;
    }

    svg {
      right: var(--space-3);
    }
  }

  // ---------- Tabla ----------
  &__tarjeta {
    overflow: hidden; // para que la tabla respete las esquinas redondeadas
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);

    app-paginador {
      display: block;
      border-top: 1px solid var(--color-border);
    }
  }

  &__tabla {
    width: 100%;
    border-collapse: collapse;

    th,
    td {
      padding: var(--space-3) var(--space-4);
      text-align: left;
      vertical-align: middle;
    }

    th {
      font: var(--font-caption);
      color: var(--color-text-muted);
      text-transform: uppercase;
      border-bottom: 1px solid var(--color-border);
    }

    td {
      font: var(--font-body);
    }

    tbody tr + tr td {
      border-top: 1px solid var(--color-border);
    }
  }

  &__etiquetas,
  &__acciones {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  &__acciones {
    flex-wrap: nowrap;
  }

  &__vacio {
    text-align: center;
  }
}

.usuarios__nombre {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.usuarios__avatar {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-full);
  background: var(--color-primary-soft);
  color: var(--color-primary);
  font: var(--font-caption);
}
```

> Si el compilador dice que un icono no existe en `@lucide/angular` (por ejemplo `LucideTrash2`), cámbialo por otro de https://lucide.dev/icons. En el proyecto ya se usa `LucideTrash` en el diálogo de borrado, así que ese seguro que existe: cámbialo en el `import`, en el array `imports` y en la plantilla (`<svg lucideTrash ...>`).

### Paso 3 · A15 Detalle

📍 **Dónde:** carpeta nueva `src/app/pages/admin/detalle-usuario/` con tres ficheros **NUEVOS**:

`src/app/pages/admin/detalle-usuario/detalle-usuario.ts`
```ts
import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { UsuarioResponse } from '../../../core/models';
import { Usuarios } from '../../../core/services/usuarios';
import { ConfirmarBorrado } from '../../../shared/confirmar-borrado/confirmar-borrado';

/** A15: ficha de un usuario. A17 (borrar) también se puede abrir desde aquí. */
@Component({
  selector: 'app-detalle-usuario',
  imports: [RouterLink, DatePipe],
  templateUrl: './detalle-usuario.html',
  styleUrl: './detalle-usuario.scss',
})
export class DetalleUsuario implements OnInit {
  private readonly usuarios = inject(Usuarios);
  private readonly avisos = inject(Avisos);
  private readonly confirmar = inject(ConfirmarBorrado);
  private readonly router = inject(Router);

  /** El :id de la ruta /admin/usuarios/:id (withComponentInputBinding). */
  readonly id = input.required<string>();

  readonly usuario = signal<UsuarioResponse | null>(null);

  ngOnInit(): void {
    this.usuarios.obtener(Number(this.id())).subscribe({
      next: (u) => this.usuario.set(u),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  borrar(u: UsuarioResponse): void {
    this.confirmar
      .abrir({
        titulo: `¿Eliminar a ${u.username}?`,
        mensaje: 'Se borrarán también sus favoritos. Esta acción no se puede deshacer.',
      })
      .subscribe((confirmado) => {
        if (!confirmado) {
          return;
        }
        this.usuarios.borrar(u.id).subscribe({
          next: () => {
            this.avisos.mostrar('Usuario eliminado', 'exito');
            this.router.navigate(['/admin/usuarios']);
          },
          error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
        });
      });
  }
}
```

`src/app/pages/admin/detalle-usuario/detalle-usuario.html`
```html
<section class="detalle">
  <a routerLink="..">← Volver a usuarios</a>

  @if (usuario(); as u) {
    <header class="detalle__cabecera">
      <div class="detalle__titulo">
        <h1>{{ u.nombre }} {{ u.apellidos }}</h1>
        @if (u.activo) {
          <span class="badge badge--verde">Activo</span>
        } @else {
          <span class="badge badge--rojo">De baja</span>
        }
      </div>
      <div class="detalle__acciones">
        <button type="button" class="btn btn--peligro" (click)="borrar(u)">Eliminar</button>
        <a class="btn btn--primario" routerLink="editar">Editar</a>
      </div>
    </header>

    <dl class="detalle__datos">
      <div>
        <dt>Usuario</dt>
        <dd>{{ u.username }}</dd>
      </div>
      <div>
        <dt>Email</dt>
        <dd>{{ u.email }}</dd>
      </div>
      <div>
        <dt>Rol</dt>
        <dd>{{ u.rol === 'ADMIN' ? 'Administrador' : 'Usuario' }}</dd>
      </div>
      <div>
        <dt>Alta</dt>
        <dd>{{ u.fechaAlta | date: 'dd/MM/yyyy' }}</dd>
      </div>
      <div>
        <dt>Último acceso</dt>
        <dd>{{ u.ultimoAcceso ? (u.ultimoAcceso | date: 'dd/MM/yyyy HH:mm') : 'Nunca' }}</dd>
      </div>
    </dl>
  }
</section>
```

`src/app/pages/admin/detalle-usuario/detalle-usuario.scss`
```scss
.detalle {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  max-width: 900px;

  &__cabecera {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: var(--space-4);
  }

  &__titulo,
  &__acciones {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }

  &__datos {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: var(--space-3);
    margin: 0;

    div {
      padding: var(--space-4);
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-md);
    }

    dt {
      font: var(--font-label);
      color: var(--color-text-muted);
    }

    dd {
      margin: var(--space-1) 0 0;
      font: var(--font-body-strong);
      overflow-wrap: anywhere;
    }
  }
}
```

### Paso 4 · A16 Formulario crear/editar

Al crear, la contraseña es obligatoria; al editar, si se deja vacía no se envía y el back no la cambia. Ojo: hay que mandar `undefined` y no `""`, porque `@Size(min = 8)` del back rechazaría la cadena vacía.

📍 **Dónde:** carpeta nueva `src/app/pages/admin/formulario-usuario/` con tres ficheros **NUEVOS**. Un mismo componente sirve para crear y para editar (lo decide la ruta, ver paso 5):

`src/app/pages/admin/formulario-usuario/formulario-usuario.ts`
```ts
import { Component, OnInit, inject, input } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { Rol, UsuarioRequest } from '../../../core/models';
import { Usuarios } from '../../../core/services/usuarios';
import { ErrorCampo } from '../../../shared/error-campo/error-campo';

/** A16: crear (/admin/usuarios/nuevo) y editar (/admin/usuarios/:id/editar) un usuario. */
@Component({
  selector: 'app-formulario-usuario',
  imports: [ReactiveFormsModule, RouterLink, ErrorCampo],
  templateUrl: './formulario-usuario.html',
  styleUrl: './formulario-usuario.scss',
})
export class FormularioUsuario implements OnInit {
  private readonly usuarios = inject(Usuarios);
  private readonly avisos = inject(Avisos);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;

  /** Solo tiene valor al editar. */
  readonly id = input<string>();

  // Las mismas reglas que UsuarioRequest en el back
  readonly form = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(60)]],
    apellidos: ['', Validators.maxLength(100)],
    username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(30)]],
    email: ['', [Validators.required, Validators.email]],
    // Obligatoria al crear; al editar, vacía = no se cambia (se ajusta en ngOnInit)
    password: ['', [Validators.minLength(8), Validators.maxLength(64)]],
    rol: this.fb.control<Rol>('USER'),
    activo: [true],
  });

  ngOnInit(): void {
    if (this.id()) {
      this.cargar();
    } else {
      this.form.controls.password.addValidators(Validators.required);
    }
  }

  cargar(): void {
    this.usuarios.obtener(Number(this.id())).subscribe({
      next: (u) =>
        this.form.patchValue({
          nombre: u.nombre,
          apellidos: u.apellidos ?? '',
          username: u.username,
          email: u.email,
          rol: u.rol,
          activo: u.activo,
        }),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const d = this.form.getRawValue();
    const request: UsuarioRequest = {
      nombre: d.nombre.trim(),
      apellidos: d.apellidos.trim() || undefined,
      username: d.username.trim(),
      email: d.email.trim(),
      // Vacía no se envía: el back no la cambia (y @Size(min = 8) no salta con null)
      password: d.password || undefined,
      rol: d.rol,
      activo: d.activo,
    };

    const peticion = this.id()
      ? this.usuarios.editar(Number(this.id()), request)
      : this.usuarios.crear(request);
    peticion.subscribe({
      next: (u) => {
        this.avisos.mostrar('Usuario guardado', 'exito');
        this.router.navigate(['/admin/usuarios', u.id]);
      },
      // 409: username o email repetidos, o el admin intenta quitarse su propio rol
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }
}
```

`src/app/pages/admin/formulario-usuario/formulario-usuario.html`
```html
<section class="formulario">
  <a routerLink="..">← Cancelar</a>
  <h1>{{ id() ? 'Editar usuario' : 'Nuevo usuario' }}</h1>

  <form class="formulario__form" [formGroup]="form" (ngSubmit)="guardar()">
    <div class="formulario__fila">
      <div class="campo">
        <label for="nombre">Nombre</label>
        <input id="nombre" type="text" formControlName="nombre" />
        <app-error-campo [control]="form.controls.nombre" />
      </div>
      <div class="campo">
        <label for="apellidos">Apellidos (opcional)</label>
        <input id="apellidos" type="text" formControlName="apellidos" />
        <app-error-campo [control]="form.controls.apellidos" />
      </div>
    </div>

    <div class="formulario__fila">
      <div class="campo">
        <label for="username">Nombre de usuario</label>
        <input id="username" type="text" autocomplete="off" formControlName="username" />
        <app-error-campo [control]="form.controls.username" />
      </div>
      <div class="campo">
        <label for="email">Email</label>
        <input id="email" type="email" autocomplete="off" formControlName="email" />
        <app-error-campo [control]="form.controls.email" />
      </div>
    </div>

    <div class="campo">
      <label for="password">
        {{ id() ? 'Nueva contraseña (vacía = no se cambia)' : 'Contraseña (mínimo 8 caracteres)' }}
      </label>
      <input id="password" type="password" autocomplete="new-password" formControlName="password" />
      <app-error-campo [control]="form.controls.password" />
    </div>

    <div class="formulario__fila">
      <div class="campo">
        <label for="rol">Rol</label>
        <select id="rol" formControlName="rol">
          <option value="USER">Usuario</option>
          <option value="ADMIN">Administrador</option>
        </select>
      </div>
      <label class="formulario__casilla">
        <input type="checkbox" formControlName="activo" />
        Cuenta activa (si no, no puede iniciar sesión)
      </label>
    </div>

    <div>
      <button type="submit" class="btn btn--primario">Guardar</button>
    </div>
  </form>
</section>
```

`src/app/pages/admin/formulario-usuario/formulario-usuario.scss`
```scss
.formulario {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  max-width: 760px;

  &__form {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  &__fila {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: var(--space-4);
    align-items: end;
  }

  &__casilla {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    height: 40px;

    input[type='checkbox'] {
      width: auto;
      height: auto;
    }
  }
}
```

### Paso 5 · Rutas

📍 **Dónde:** `src/app/app.routes.ts` · **EDITAR**. Es el **único fichero compartido** del front que tocas: cambia **solo estas líneas**.

Busca el bloque `path: 'admin'` y, dentro de su `children`, las rutas de usuarios. Están **después** de la ruta `realizaciones` (A12) y **antes** del comentario `// "Mi perfil" del menú de admin`. Hoy son cuatro rutas con `loadComponent: pendiente`:

- `{ path: 'usuarios', loadComponent: pendiente, ... }`
- `path: 'usuarios/nuevo'`
- `path: 'usuarios/:id'`
- `path: 'usuarios/:id/editar'`

**Borra esas cuatro** (de `path: 'usuarios'` hasta el cierre de `usuarios/:id/editar`) y **pega en su lugar**:

```ts
      {
        path: 'usuarios',
        loadComponent: () =>
          import('./pages/admin/usuarios-admin/usuarios-admin').then((m) => m.UsuariosAdmin),
        data: { pantalla: 'A14 · Usuarios' },
      },
      {
        path: 'usuarios/nuevo',
        loadComponent: () =>
          import('./pages/admin/formulario-usuario/formulario-usuario').then(
            (m) => m.FormularioUsuario,
          ),
        data: { pantalla: 'A16 · Crear usuario' },
      },
      {
        path: 'usuarios/:id',
        loadComponent: () =>
          import('./pages/admin/detalle-usuario/detalle-usuario').then((m) => m.DetalleUsuario),
        data: { pantalla: 'A15 · Detalle de usuario' },
      },
      {
        path: 'usuarios/:id/editar',
        loadComponent: () =>
          import('./pages/admin/formulario-usuario/formulario-usuario').then(
            (m) => m.FormularioUsuario,
          ),
        data: { pantalla: 'A16 · Editar usuario' },
      },
```

> `usuarios/nuevo` tiene que ir **antes** que `usuarios/:id`, si no Angular tomaría "nuevo" como un id. Ya viene en ese orden. No toques las rutas de `tests`, `preguntas`, `etiquetas`, `realizaciones` ni `perfil`, ni ejecutes Prettier sobre todo el fichero.

### Commit del front

📍 **Dónde:** terminal en `opify-frontend/`.

```bash
npm test
npm run build
git add src
git commit -m "feat: A14 usuarios, A15 detalle, A16 formulario y A17 diálogo de borrado"
git push -u origin feature/HU-09-gestion-usuarios
```

### Probar el front
Con el back arrancado: `npm start`, entrar en `http://localhost:4200` con `admin` / `admin1234` e ir a **Usuarios**.
1. La tabla lista los usuarios con su rol y estado. El buscador filtra mientras escribes (prueba sin tildes) y el desplegable filtra por rol.
2. **Nuevo usuario**: guarda y lleva a la ficha. Repite el username → aviso de error del back (409).
3. **Editar**: cambia el email sin tocar la contraseña. Desactívalo y comprueba que ya no puede entrar.
4. Edítate a ti mismo y quítate el rol de administrador → aviso 409.
5. **Eliminar** desde la tabla y desde la ficha: con un usuario nuevo funciona; contigo mismo o con `user` (tiene realizaciones) sale el aviso 409.

---

## Al terminar
- PR de cada repo a `develop` con `Closes #12` (2 aprobaciones).
- No se ha cambiado ningún DTO.
- Exportar la sesión de IA a `ia/<nombre>/tarea_fecha.md`.
