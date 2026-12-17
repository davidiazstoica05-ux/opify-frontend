# HU-06 · Mejoras de realizar test (front) — 17/12/2026

Continuación de `HU-06-realizar-test-front_2026-12-16.md`: resultado sobre el número de preguntas,
modal para confirmar la entrega y volver a un test a medias tras cambiar de pantalla.
Las preguntas del alumno van literales; las respuestas del asistente, resumidas.

---

**Mario:** Vamos a hacer una cosa. Analiza el estado del repo y vamos a corregir una cosa de la issue hu-06. Quiero que en vez de salie 0/10 preguntas por ejemplo, salga partido del numero de preguntaas que contenga el test. Tambien quiero que al finalizar el test, salte un modal preguntando si quiere confirmar. Por ultimo, si estoy haciendo un test y cambio de pagina, se me pierde el test. Quiero que cuando me cambie de pagina, haya alguna forma para volver al test. Dame el comando de bash para cambiarme de rama. Posteriormente, dame el codigo que vas a modificar. Cuando te dé mi aprobación, lo cambias. Exporta tambien esta conversacion a la carpea de ia de esta issue.

**Asistente:** Estado: el front de la HU-06 está en `feature/HU-06-realizar-test-front` (sin PR a `develop`
todavía); la carpeta local estaba en `feature/15-etiquetas` con `app.routes.ts` modificado solo por
fines de línea. Da los comandos para descartar ese cambio y pasar a la rama de la HU-06.

Propone, sin escribir nada aún:
- U5: `aciertos / nº de preguntas` en lugar de `nota / 10`.
- U4: el `confirm()` del navegador se cambia por el diálogo compartido (`ConfirmarBorrado`), con una
  opción `peligro: false` para que no salga la papelera ni el botón rojo.
- U4: al salir sin entregar, el estado (realización, marcadas, pregunta actual y hora de fin) se guarda
  en el servicio `Realizaciones`, que vive mientras la app esté abierta. El layout muestra un aviso
  "Volver al test" y, al volver, se sigue donde se dejó. El reloj se calcula con la hora de fin, así el
  tiempo sigue corriendo fuera; si se acabó, se entrega al volver.

**Mario:** vale hazlo tu en el codigo y dame el comando de git para subirlo y que se actualice la pr para que david pueda probar que ya va bien y aceptar el merge

**Asistente:** Aplica los cambios en 9 archivos (`resultado.html`, `confirmar-borrado-dialog.ts/.html`,
`realizacion.ts`, `realizaciones.ts`, `main-layout.ts/.html/.scss` y `realizar-test.ts`). `ng build` y los
17 tests del front pasan. Da los comandos de `git add`, `commit` y `push` a la rama de la HU-06: el PR de esa
rama se actualiza solo con el push.
