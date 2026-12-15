<!--
Rellena cada apartado y borra los comentarios. La PR va a `develop` y se mergea con squash.
-->

Closes #<!-- número de la issue de ESTE repo (el mismo que la HU en el otro repo) -->

## HU y qué hace

**HU-XX ·** <!-- nombre de la historia -->

<!-- 2-4 frases: qué cambia y por qué. Si es una parte de la HU y no la cierra, usa "Part of #n" en vez de "Closes". -->

## Cómo probarlo

<!-- Pasos para que quien revise lo vea funcionar. Ej.:
1. Back: `./mvnw spring-boot:run` (perfil dev). Front: `npm start`.
2. Entra en `/admin/tests` y pulsa la papelera de un test.
3. Debe salir el diálogo de confirmación y, al aceptar, el test desaparece del listado.
-->

## Capturas

<!-- Si cambia alguna pantalla: captura al lado de la del Figma (U../A..). Si no, borra este apartado. -->

## Checklist

- [ ] El CI (job `build`) está en verde.
- [ ] La PR va a `develop` y solo toca ficheros de mi HU (o de la base común, avisando).
- [ ] Si he cambiado un DTO: back, interface del front y `docs/API.md` en la misma PR, y he avisado al grupo.
- [ ] Endpoints nuevos con su `@PreAuthorize` (back) / pantallas nuevas con su ruta en `app.routes.ts` (front).
- [ ] Sin `console.log`, `System.out.println`, código comentado ni ficheros de mi máquina (`.vscode/`, `.env`, `analytics` en `angular.json`).
- [ ] He subido el log de la IA a `ia/<mi-usuario>/HU-XX_fecha.md`.
