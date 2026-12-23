# HU-11 · Gestión de tests (front) — 18/12/2026

Conversación de trabajo para la parte front de la HU-11: A2 listado, A3 detalle, A4 formulario y A5 borrado. Respuestas del asistente resumidas.

---

**Raúl:** Vamos con el front de la HU-11: el listado A2, el detalle A3, el formulario A4 para crear y editar, y el borrado A5. Una tarea y un commit cada vez, y aprovecha el `Paginador` y el `ConfirmarBorrado` que ya tenemos.

**Asistente:** Paso 1: A2 `tests-admin` con búsqueda, filtro de estado y `Paginador`.

**Raúl:** Commit hecho. Sigue con el formulario y el borrado. Si el back devuelve un 409, que el usuario lo vea claro.

**Asistente:** Paso 2: A4 `formulario-test` con Reactive Forms, para crear y editar. Paso 3: A5 con `ConfirmarBorrado` y el aviso del 409.

**Raúl:** Te paso el diseño de Figma de la A2. Quiero que la pantalla quede igual: columnas, badges, botones y espaciado. Antes de darlo por bueno, compara cómo queda con el diseño.

**Asistente:** Ajusta columnas (nombre, etiquetas, preguntas, realizaciones, estado, actualización), badges y botones de icono. Lo verifica renderizando la pantalla y comparándola con el diseño.

**Raúl:** ¿Cómo arranco el front en local para probarlo?

**Asistente:** `npm start` (o `npx ng serve`) y abrir `http://localhost:4200`.
