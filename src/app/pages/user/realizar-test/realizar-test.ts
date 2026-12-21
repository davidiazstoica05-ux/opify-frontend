import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LucideCheck, LucideClock } from '@lucide/angular';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { PreguntaEnCursoResponse, RealizacionEnCursoResponse } from '../../../core/models';
import { Realizaciones } from '../../../core/services/realizaciones';
import { ConfirmarBorrado } from '../../../shared/confirmar-borrado/confirmar-borrado';

/** U4: hacer un test. */
@Component({
  selector: 'app-realizar-test',
  imports: [RouterLink, LucideCheck, LucideClock],
  templateUrl: './realizar-test.html',
  styleUrl: './realizar-test.scss',
})
export class RealizarTest implements OnInit, OnDestroy {
  private readonly realizaciones = inject(Realizaciones);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly avisos = inject(Avisos);
  private readonly confirmar = inject(ConfirmarBorrado);

  // Lo que devuelve el back al empezar. Es signal porque llega más tarde (petición HTTP)
  // y así la pantalla se repinta sola cuando llega.
  readonly realizacion = signal<RealizacionEnCursoResponse | null>(null);

  // Posición de la pregunta que se está viendo (0 = la primera).
  actual = 0;

  // Ids de todas las opciones que ha marcado el usuario. Ejemplo: [12, 21, 30]
  marcadas: number[] = [];

  // Segundos que quedan (0 = sin límite). Es signal porque cambia cada segundo
  // sin que el usuario pulse nada, y así la pantalla se repinta.
  readonly segundos = signal(0);

  // Número que da setInterval; sirve para pararlo después.
  private reloj = 0;

  // Momento (ms) en que se acaba el tiempo; null = sin límite.
  private finEn: number | null = null;

  // true cuando el back ya ha corregido el test: al salir no hay nada que guardar.
  private entregado = false;

  // Al entrar: si este test estaba a medias, sigue donde lo dejó; si no, empieza una realización.
  ngOnInit(): void {
    const testId = Number(this.route.snapshot.paramMap.get('id'));
    const guardado = this.realizaciones.enCurso();
    this.realizaciones.enCurso.set(null); // estando en U4 no se muestra el aviso
    if (guardado?.realizacion.testId === testId) {
      this.marcadas = guardado.marcadas;
      this.actual = guardado.actual;
      this.maxVisitada = guardado.actual;
      this.cargar(guardado.realizacion, guardado.finEn);
      return;
    }
    this.realizaciones.iniciar(testId).subscribe({
      next: (r) =>
        this.cargar(r, r.tiempoLimiteMin ? Date.now() + r.tiempoLimiteMin * 60000 : null),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  // Si sale sin entregar, se guarda en el servicio para poder volver.
  ngOnDestroy(): void {
    window.clearInterval(this.reloj);
    const r = this.realizacion();
    if (r && !this.entregado) {
      this.realizaciones.enCurso.set({
        realizacion: r,
        marcadas: this.marcadas,
        actual: this.actual,
        finEn: this.finEn,
      });
    }
  }

  private cargar(r: RealizacionEnCursoResponse, finEn: number | null): void {
    this.realizacion.set(r);
    this.finEn = finEn;
    if (finEn) {
      this.reloj = window.setInterval(() => this.tic(), 1000);
      this.tic(); // después del setInterval: si ya no queda tiempo, enviar() lo para
    }
  }

  // ¿Está marcada esta opción?
  estaMarcada(opcionId: number): boolean {
    return this.marcadas.includes(opcionId);
  }

  // Quita una opción de la lista: crea una lista nueva con todas menos esa.
  quitar(opcionId: number): void {
    const nueva: number[] = [];
    for (const id of this.marcadas) {
      if (id !== opcionId) {
        nueva.push(id);
      }
    }
    this.marcadas = nueva;
  }

  // Cuando el usuario pulsa una opción.
  marcar(pregunta: PreguntaEnCursoResponse, opcionId: number): void {
    // Si solo se puede marcar una (radio), primero quitamos las de esta pregunta.
    if (!pregunta.multiple) {
      for (const opcion of pregunta.opciones) {
        this.quitar(opcion.id);
      }
    }
    // Si ya estaba marcada, se desmarca; si no, se marca.
    if (this.estaMarcada(opcionId)) {
      this.quitar(opcionId);
    } else {
      this.marcadas.push(opcionId);
    }
  }

  // Posición más lejana que ha visto el usuario: sirve para distinguir "en blanco" de "sin responder".
  private maxVisitada = 0;

  anterior(): void {
    this.ir(this.actual - 1);
  }

  siguiente(): void {
    this.ir(this.actual + 1);
  }

  /** Salta a una pregunta desde el panel lateral. */
  ir(posicion: number): void {
    this.actual = posicion;
    this.maxVisitada = Math.max(this.maxVisitada, posicion);
  }

  /** Botón "Dejar en blanco": quita lo marcado en la pregunta actual y pasa a la siguiente. */
  dejarEnBlanco(r: RealizacionEnCursoResponse): void {
    for (const opcion of r.preguntas[this.actual].opciones) {
      this.quitar(opcion.id);
    }
    if (this.actual < r.preguntas.length - 1) {
      this.siguiente();
    }
  }

  /** ¿Tiene alguna opción marcada esta pregunta? */
  respondida(pregunta: PreguntaEnCursoResponse): boolean {
    return pregunta.opciones.some((o) => this.estaMarcada(o.id));
  }

  /** Estado de la pregunta para colorear su número en el panel lateral. */
  estado(pregunta: PreguntaEnCursoResponse, posicion: number): string {
    if (posicion === this.actual) {
      return 'actual';
    }
    if (this.respondida(pregunta)) {
      return 'respondida';
    }
    return posicion < this.maxVisitada ? 'blanco' : 'pendiente';
  }

  totalRespondidas(r: RealizacionEnCursoResponse): number {
    return r.preguntas.filter((p) => this.respondida(p)).length;
  }

  /** Suma de la puntuación de todas las preguntas (cabecera de U4). */
  puntosTotales(r: RealizacionEnCursoResponse): number {
    return r.preguntas.reduce((total, p) => total + p.puntuacion, 0);
  }

  /** Letra de la opción: A, B, C... */
  letra(posicion: number): string {
    return String.fromCharCode(65 + posicion);
  }

  // Calcula lo que queda a partir de finEn: así el tiempo sigue corriendo fuera de U4.
  private tic(): void {
    this.segundos.set(Math.max(0, Math.round((this.finEn! - Date.now()) / 1000)));
    if (this.segundos() === 0) {
      this.enviar(); // se acabó el tiempo: se entrega sin preguntar
    }
  }

  // Texto del reloj, por ejemplo "9:05".
  textoReloj(): string {
    const min = Math.floor(this.segundos() / 60);
    const seg = this.segundos() % 60;
    return min + ':' + (seg < 10 ? '0' + seg : seg);
  }

  // Botón "Finalizar": pregunta con el diálogo antes de enviar.
  finalizar(): void {
    this.confirmar
      .abrir({
        titulo: '¿Finalizar el test?',
        mensaje: 'Las preguntas sin contestar contarán como en blanco.',
        textoConfirmar: 'Sí, finalizar',
        peligro: false,
      })
      .subscribe((ok) => {
        if (ok) {
          this.enviar();
        }
      });
  }

  // Envía las respuestas y, si va bien, pasa a la pantalla de resultado (U5).
  enviar(): void {
    window.clearInterval(this.reloj);
    const r = this.realizacion()!;

    // Para cada pregunta, juntamos sus opciones marcadas.
    const respuestas = [];
    for (const pregunta of r.preguntas) {
      const opcionIds: number[] = [];
      for (const opcion of pregunta.opciones) {
        if (this.estaMarcada(opcion.id)) {
          opcionIds.push(opcion.id);
        }
      }
      respuestas.push({ preguntaId: pregunta.preguntaId, opcionIds: opcionIds }); // vacía = en blanco
    }

    this.realizaciones.finalizar(r.id, { respuestas: respuestas }).subscribe({
      next: () => {
        this.entregado = true;
        this.router.navigate(['/app/realizaciones', r.id]);
      },
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }
}
