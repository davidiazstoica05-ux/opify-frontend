# HU-06 · Realizar un test y ver el resultado (front) — 16/12/2026

Continuación de la sesión del back de la HU-06 (`ia/Mario_Perez/9-realizar-test_2026-12-16.md` en opify-backend):
dudas sobre los tests unitarios, errores de git, paginador de la HU-10 y front de la HU-06
(servicio, U4 realizar test con temporizador y U5 resultado).
Las preguntas del alumno van literales; las respuestas del asistente, resumidas.

---

**Mario:** ya esta hecha la tarjeta hu-06 de back no?

**Asistente:** El código cubre el checklist de la #9, pero la tarjeta se cierra cuando el PR con
`Closes #9` entre en `develop` (2 aprobaciones). Falta probar los endpoints con la app arrancada.

**Mario:** cuales son los test unitarios

**Mario:** enseñamelos en el codigo

**Mario:** eso ya estaba?

**Asistente:** No: `RealizacionTest.java` es nuevo; antes solo estaba `OpifyApplicationTests`. Prueba
`finalizar` sin Spring: acierto, fallo y en blanco con nota 2,22, y nota nunca negativa.

**Mario:** en el paso 1 no me has dicho nada de eso

**Asistente:** Lo mencionó en una línea pero no enseñó el código; reconoce el fallo y a partir de ahí
enseña el código de cada archivo nuevo antes de escribirlo.

**Mario:** que son tests?

**Asistente:** Código que comprueba otro código con datos inventados: preparar, ejecutar, comprobar.
Avisan si algo se rompe y el CI los ejecuta en cada PR.

**Mario:** (pega la salida de git: los comandos se ejecutaron en la carpeta del front)

**Mario:** como lo arreglo, no me he dado cuenta

**Asistente:** No se ha roto nada: se subió al front una rama vacía igual que `develop`. Da los comandos
para borrarla y vuelve a dar los del back con el `cd` delante.

**Mario:** esta exportada la conversacion en el commit no?

**Asistente:** Sí, el commit `6e8174a` incluye el log, hasta los comandos de commit.

**Mario:** como habias hecho la paginacion?

**Asistente:** `@PageableDefault` en el controller, método derivado con `Pageable` en el repositorio,
el service elige consulta y `PageResponse` adapta el `Page` de Spring para el front.

**Mario:** pero en el frontend no aparece

**Mario:** en la rama del front estan las flechas para paginar las preguntas?

**Mario:** antes lo hemos hecho? es lo que te habia pedido

**Asistente:** Sí: la A6 con paginador y el commit `f3cae63` (las flechas se ven con una sola página)
están en `develop`, pero la rama local del front salía de una versión anterior. No hay que reescribir
nada: basta con `git merge develop` en la rama.

**Mario:** si yo ejecuto el proyecto voy a ver las flechas de paginacion?

**Mario:** pues tenemos que hacerlo el codigo

**Mario:** que acabo de hgacer

**Asistente:** Los comandos se ejecutaron en el back: `develop` del back se actualizó con la HU-10
mergeada (`9b4a26e`). En el front no cambió nada.

**Mario:** he cambiado algo en develop?

**Mario:** he traido a mi rama lo de develop?

**Asistente:** `pull` solo descarga; no hay commits ni push. Ninguna rama de trabajo cambió.

**Mario:** que hago ahora mismo. analiza el estado total del repo remoto y local

**Asistente:** HU-10 cerrada; PR #24 (HU-06 back) limpio y sin revisiones; PRs abiertos de HU-02, HU-04
y HU-07. Todos tocan `docs/API.md` (conflicto menor posible). Siguiente: actualizar la rama del front
y hacer el front de la HU-06.

**Mario:** mira que esta todo correcto, ahora mismo david no puede revisar, por lo tanto podemos continuar o no?

**Asistente:** Sí: el front ya contiene `develop` y las interfaces de `realizacion.ts` coinciden con el back.
Propone `core/services/realizaciones.ts` con `iniciar`, `finalizar` y `obtener`.

**Mario:** el iniciar crea un test?

**Asistente:** No: crea una realización (el registro de que un usuario empieza un test que ya existe).

**Mario:** vale entiendo, hazlo tu y continuamos

**Mario:** Aclaro, solo quiero que hagas el codigo que acabas de mandarme, a partir de ahi, continuamos con la funcionalidad

**Asistente:** Escribe solo el servicio y propone U4.

**Mario:** hazlo mas basico, no entiendo ni la mitad. Quiero que hagas un codigo sencillo con funciones y cosas clasicas. Devuelveme el codigo mas sencillo y explicado

**Mario:** Alomejor es cosa mia pero pienso que el ts es complejo. Yo no llego a ese nivel, no he aprendido tanto

**Asistente:** Pregunta qué partes no se entienden; Mario señala guardar las respuestas y el `splice`.
Las respuestas pasan a ser una lista simple de ids de opciones marcadas, con `push`, `includes` y bucles `for`:

```ts
marcar(pregunta: PreguntaEnCursoResponse, opcionId: number): void {
  // Si solo se puede marcar una (radio), primero quitamos las de esta pregunta.
  if (!pregunta.multiple) {
    for (const opcion of pregunta.opciones) {
      this.quitar(opcion.id);
    }
  }
  if (this.estaMarcada(opcionId)) {
    this.quitar(opcionId);
  } else {
    this.marcadas.push(opcionId);
  }
}
```

**Mario:** como quedaria el ts

**Mario:** (pregunta por el bucle que prepara las respuestas) explicame esto

**Asistente:** Dos bucles: por cada pregunta, recorre sus opciones y apunta las marcadas; el resultado es
`[{ preguntaId, opcionIds }]`, con lista vacía = en blanco.

**Mario:** vale haz este codigo y continuamos con lo siguiente

**Asistente:** Crea U4 (`pages/user/realizar-test`) y su ruta. Propone U5 (`pages/user/resultado`).

**Mario:** que es la r exactamente que se setea?

**Mario:** y en resultado que se guarda?, que objeto es la r?

**Asistente:** `r` es la respuesta del back que Angular pasa a `next`; en U5 es un
`RealizacionDetalleResponse` (`resumen` con nota y contadores, y `respuestas` con la corrección de cada
pregunta), que se guarda en el signal `resultado`.

**Mario:** vale hazlo y continuamos

**Asistente:** Crea U5 y su ruta. Propone el temporizador con `setInterval`.

**Mario:** la navegacion entre preguntas está?

**Asistente:** Sí: `actual`, `anterior()`, `siguiente()` y los botones Anterior / Siguiente / Finalizar.

**Mario:** explicame mejor este codigo

**Asistente:** Explica el reloj paso a paso: `segundos` como signal, `setInterval` cada segundo,
`textoReloj` para "9:05", `clearInterval` al enviar y al salir, y `finalizar` dividido en preguntar y `enviar`.

**Mario:** vale hazlo y seguimos

**Asistente:** Añade el temporizador. `ng build` y los 17 tests del front pasan.

**Mario:** creo que realizar test no esta actualizada no? o si?

**Asistente:** Sí lo está; el editor tenía la versión anterior abierta.

**Mario:** y en el front me pongo en hu06 no?

**Mario:** todo bien

**Asistente:** Exporta la conversación y da los comandos de commit del front.
