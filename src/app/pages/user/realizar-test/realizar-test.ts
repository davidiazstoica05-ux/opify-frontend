import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Avisos } from '../../../core/errores/avisos';
import { mensajeDeError } from '../../../core/errores/problem-details';
import { PreguntaEnCursoResponse, RealizacionEnCursoResponse } from '../../../core/models';
import { Realizaciones } from '../../../core/services/realizaciones';

/** U4: hacer un test. */
@Component({
  selector: 'app-realizar-test',
  templateUrl: './realizar-test.html',
  styleUrl: './realizar-test.scss',
})
export class RealizarTest implements OnInit, OnDestroy {
  private readonly realizaciones = inject(Realizaciones);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly avisos = inject(Avisos);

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

  // Al entrar en la pantalla: lee el id del test de la URL y empieza la realización.
  ngOnInit(): void {
    const testId = Number(this.route.snapshot.paramMap.get('id'));
    this.realizaciones.iniciar(testId).subscribe({
      next: (r) => {
        this.realizacion.set(r);
        if (r.tiempoLimiteMin) {
          this.empezarReloj(r.tiempoLimiteMin * 60);
        }
      },
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }

  // Si el usuario se va de la pantalla, paramos el reloj.
  ngOnDestroy(): void {
    window.clearInterval(this.reloj);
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

  anterior(): void {
    this.actual--;
  }

  siguiente(): void {
    this.actual++;
  }

  // Pone el reloj en marcha: cada 1000 ms (1 segundo) resta 1.
  empezarReloj(total: number): void {
    this.segundos.set(total);
    this.reloj = window.setInterval(() => {
      this.segundos.set(this.segundos() - 1);
      if (this.segundos() === 0) {
        this.enviar(); // se acabó el tiempo: se entrega sin preguntar
      }
    }, 1000);
  }

  // Texto del reloj, por ejemplo "9:05".
  textoReloj(): string {
    const min = Math.floor(this.segundos() / 60);
    const seg = this.segundos() % 60;
    return min + ':' + (seg < 10 ? '0' + seg : seg);
  }

  // Botón "Finalizar": pregunta antes de enviar.
  finalizar(): void {
    if (confirm('¿Finalizar el test? Las preguntas sin contestar contarán como en blanco.')) {
      this.enviar();
    }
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
      next: () => this.router.navigate(['/app/realizaciones', r.id]),
      error: (err) => this.avisos.mostrar(mensajeDeError(err), 'error'),
    });
  }
}
