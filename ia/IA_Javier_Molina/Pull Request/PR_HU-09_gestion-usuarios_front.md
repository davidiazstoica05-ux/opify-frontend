Closes #12

## HU y qué hace

**HU-09 · Gestionar usuarios como administrador (front)**

Añade las cuatro pantallas de gestión de usuarios del ADMIN: **A14 Usuarios** (listado con buscador, filtro por rol, paginador y acciones), **A15 Detalle**, **A16 Formulario** para crear y editar, y **A17 diálogo de borrado** (el común `ConfirmarBorrado`, desde el listado y desde la ficha). Usa el paginador, el diálogo de borrado, los avisos y el `ErrorCampo` de HU-01. Esta PR es solo el front: los endpoints están en la PR del repo `opify-backend` (hay que mergear primero esa).

| Pieza | Dónde | Cómo se usa |
|---|---|---|
| Servicio | `core/services/usuarios.ts` | `listar`, `obtener`, `crear`, `editar` y `borrar` sobre `/usuarios` con los modelos que ya había |
| A14 Usuarios + A17 | `pages/admin/usuarios-admin/` | Búsqueda que espera 300 ms, desplegable de rol, tabla con avatar, rol y estado, y acciones ver / editar / eliminar |
| A15 Detalle | `pages/admin/detalle-usuario/` | Ficha del usuario con botones Editar y Eliminar |
| A16 Formulario | `pages/admin/formulario-usuario/` | Un solo componente para crear (`/admin/usuarios/nuevo`) y editar (`/admin/usuarios/:id/editar`), con Reactive Forms |
| Rutas | `app.routes.ts` | Solo se sustituyen los cuatro `loadComponent` de las rutas de usuarios |

## Cómo probarlo

Back de la rama `feature/HU-09-gestion-usuarios` arrancado (`./mvnw spring-boot:run`) y, en el front, `npm ci` y `npm start`. Entrar en <http://localhost:4200> con `admin` / `admin1234` e ir a **Usuarios**:

1. La tabla lista los usuarios con su rol y su estado. El buscador filtra mientras escribes (prueba sin tildes) y el desplegable filtra por rol.
2. **Nuevo usuario**: guarda y lleva a la ficha. Si repites el username o el email, sale el aviso rojo del back (409) y no se pierde lo escrito.
3. **Editar**: cambia el email sin tocar la contraseña (vacía = no se cambia). Desactívalo y comprueba que ya no puede entrar.
4. Edítate a ti mismo y quítate el rol de administrador → aviso 409.
5. **Eliminar** desde la tabla y desde la ficha: con un usuario recién creado funciona; contigo mismo o con `user` (tiene realizaciones) sale el aviso 409.
6. Con el back parado: aviso rojo y la pantalla no se rompe.
7. `npm test -- --watch=false` (todo en verde) y `npm run build`.

## Qué mirar con más atención

- **Orden de las rutas:** `usuarios/nuevo` va antes que `usuarios/:id`; si no, Angular tomaría «nuevo» como un id.
- **Contraseña al editar:** si el campo está vacío se envía `undefined`, no `""`, porque `@Size(min = 8)` del back rechazaría la cadena vacía. Al crear es obligatoria.
- **Un mismo componente para crear y editar:** lo decide la entrada `id` (solo tiene valor en la ruta de edición).
- **Borrado:** reutiliza `ConfirmarBorrado`; tras borrar el último usuario de una página, el listado vuelve a la página anterior.
- Los errores del back (409 por duplicados, por borrarse a uno mismo o por tener realizaciones) se muestran con el aviso común de HU-01, que ya lee `title` y `detail` del Problem Details.

## Decisiones y cosas pendientes

- No cambia ningún DTO ni las interfaces de `core/models`: `UsuarioResponse` y `UsuarioRequest` ya existían.
- **Diseño sin contrastar con el Figma:** la distribución de A14–A17 sigue el estilo de A2 (tests); conviene ajustarla con las capturas del Figma.
- Si algún icono de `@lucide/angular` no existe en la versión instalada, se sustituye por otro (p. ej. `LucideTrash`, que ya usa el diálogo de borrado).
- `app.routes.ts` también lo tocan otras HU: si hay conflicto de merge, se conservan los dos lados.
- Esta PR no incluye tests nuevos.

## Capturas

<!-- A14 con datos y con el buscador filtrando; A15 con un usuario; A16 en crear y en editar (con un error 409); diálogo A17. Si es posible, al lado de la pantalla del Figma. -->

## Checklist

- [ ] El CI (job build) está en verde.
- [x] La PR va a `develop` y solo toca ficheros de mi HU (el servicio, tres carpetas de pages y las cuatro rutas de `app.routes.ts`).
- [x] No cambia ningún DTO ni las interfaces de `core/models`.
- [x] Pantallas nuevas con su ruta en `app.routes.ts`.
- [x] Sin `console.log`, código comentado ni ficheros de mi máquina (`.vscode/`, `.env`, sin analytics en `angular.json`).
- [ ] He subido el log de la IA a `ia/molinahejav26-ops/HU-09_2026-12-18.md`.
