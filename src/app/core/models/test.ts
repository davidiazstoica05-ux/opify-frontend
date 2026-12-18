import { PenalizacionFallo } from './enums';
import { EtiquetaResponse } from './etiqueta';

/** Tarjeta de test en listados (U2, A2, U11). */
export interface TestResumenResponse {
  id: number;
  nombre: string;
  descripcion: string | null;
  numPreguntas: number;
  puntuacionMaxima: number;
  tiempoLimiteMin: number | null;
  penalizacionFallo: PenalizacionFallo;
  publicado: boolean;
  fechaCreacion: string;
  fechaActualizacion: string | null;
  /** Veces que se ha hecho (columna "Realiz." de A2). */
  numRealizaciones: number;
  etiquetas: EtiquetaResponse[];
  /** Si el usuario actual lo tiene en favoritos (corazón). */
  favorito: boolean;
}

/** Pregunta dentro de un test, sin respuestas (para no revelar las correctas). */
export interface TestPreguntaResponse {
  preguntaId: number;
  orden: number;
  enunciado: string;
  puntuacion: number;
}

/** Ficha del test (U3, A3). */
export interface TestDetalleResponse {
  id: number;
  nombre: string;
  descripcion: string | null;
  tiempoLimiteMin: number | null;
  penalizacionFallo: PenalizacionFallo;
  publicado: boolean;
  fechaCreacion: string;
  fechaActualizacion: string | null;
  creadoPor: string | null;
  puntuacionMaxima: number;
  etiquetas: EtiquetaResponse[];
  preguntas: TestPreguntaResponse[];
  /** Si el usuario actual lo tiene en favoritos (corazón). */
  favorito: boolean;
}

/** El orden de las preguntas es el de la lista. */
export interface TestPreguntaRequest {
  preguntaId: number;
  puntuacion: number;
}

/** Crear / editar test (A4). */
export interface TestRequest {
  nombre: string;
  descripcion?: string;
  tiempoLimiteMin?: number | null;
  penalizacionFallo: PenalizacionFallo;
  publicado: boolean;
  etiquetaIds: number[];
  preguntas: TestPreguntaRequest[];
}
