import { EstadoRealizacion } from './enums';
import { OpcionResponse } from './pregunta';

/** Opción SIN la marca de correcta: lo que ve el usuario mientras hace el test. */
export interface OpcionEnCursoResponse {
  id: number;
  orden: number;
  texto: string;
}

export interface PreguntaEnCursoResponse {
  preguntaId: number;
  orden: number;
  enunciado: string;
  puntuacion: number;
  /** Si es true, el usuario puede marcar varias (checkbox en vez de radio). */
  multiple: boolean;
  opciones: OpcionEnCursoResponse[];
}

/** Respuesta de la API al empezar un test (U4). */
export interface RealizacionEnCursoResponse {
  id: number;
  testId: number;
  testNombre: string;
  fechaInicio: string;
  tiempoLimiteMin: number | null;
  preguntas: PreguntaEnCursoResponse[];
}

/** Lo marcado en una pregunta. opcionIds vacío = en blanco. */
export interface RespuestaUsuarioRequest {
  preguntaId: number;
  opcionIds: number[];
}

/** Test empezado y sin entregar, guardado al salir de U4 para poder volver. */
export interface TestEnCurso {
  /** De quién es: en un mismo navegador pueden entrar varios usuarios. */
  usuarioId: number;
  realizacion: RealizacionEnCursoResponse;
  marcadas: number[];
  actual: number;
  /** Segundos que quedaban al salir (0 si el test no tiene límite). */
  segundos: number;
}

export interface FinalizarRealizacionRequest {
  respuestas: RespuestaUsuarioRequest[];
}

/** Fila de listados de realizaciones (U6, A12). */
export interface RealizacionResumenResponse {
  id: number;
  testId: number;
  testNombre: string;
  username: string;
  fechaInicio: string;
  fechaFin: string | null;
  estado: EstadoRealizacion;
  puntuacionObtenida: number;
  puntuacionMaxima: number;
  /** Sobre 10. */
  nota: number;
  aciertos: number;
  fallos: number;
  enBlanco: number;
}

/** Corrección de una pregunta (U5). */
export interface RespuestaUsuarioResponse {
  preguntaId: number;
  enunciado: string;
  explicacion: string | null;
  opciones: OpcionResponse[];
  opcionesMarcadas: number[];
  correcta: boolean;
  /** Positivo si suma, negativo si penaliza. */
  puntos: number;
}

/** Resultado completo de una realización (U5). */
export interface RealizacionDetalleResponse {
  resumen: RealizacionResumenResponse;
  respuestas: RespuestaUsuarioResponse[];
}
