# HU-05 · Favoritos (front) — 17/12/2026

Conversación de trabajo para la parte front de la HU-05: corazón en U2/U3 y pantalla U11. Respuestas del asistente resumidas.

---

**Raúl:** Ya estoy en el repo de front, en la rama de la HU-05. ¿Qué tarea de la checklist falta? Hazla, y reutiliza los componentes compartidos que ya hay; crea uno nuevo solo si se va a usar en más de una pantalla.

**Asistente:** Service `Favoritos` (`core/services/favoritos.ts`) y componente compartido `boton-favorito`.

**Raúl:** Commit hecho. Sigue con la pantalla U11 y el corazón en U2 y U3.

**Asistente:** Pantalla U11 `mis-favoritos` con `Paginador`, y el corazón en U2 y U3. Campo `favorito` añadido a la interface de test.

**Raúl:** Al traerme `develop` me ha saltado un conflicto en `app.routes.ts`. Resuélvelo, pero sin perder ninguna ruta de otras HU que ya estén en `develop`.

**Asistente:** Lo resuelve conservando la ruta `perfil` de la HU-03 y la de `favoritos`.

**Raúl:** ¿Con esto queda la HU-05 terminada en back y front según la checklist? Si es así, hazme un md de cada issue (back y front) con la checklist, los archivos, los commits y los avisos, para pasárselo al equipo.

**Asistente:** Confirma que la checklist está completa y crea `HU-05_back.md` y `HU-05_front.md`.
