import { EstadoPregunta, TipoPregunta } from './enums';
import { EtiquetaResponse } from './etiqueta';
import { TemaResponse } from './tema';

/**
 * Cada alternativa (A, B, C, D) de una pregunta. Lo que contesta el usuario es RespuestaUsuario.
 * Opción CON la marca de correcta: solo ADMIN o en la corrección (U5). */
export interface OpcionResponse {
  id: number;
  orden: number;
  texto: string;
  correcta: boolean;
}

/** Pregunta del banco (A6–A8). */
export interface PreguntaResponse {
  id: number;
  enunciado: string;
  explicacion: string | null;
  tema: TemaResponse;
  etiquetas: EtiquetaResponse[];
  tipo: TipoPregunta;
  /** true si tiene más de una respuesta correcta (se calcula en el back). */
  multiple: boolean;
  /** En cuántos tests está. */
  vecesUsada: number;
  /** Fecha y hora ISO de la última modificación. */
  fechaActualizacion: string;
  opciones: OpcionResponse[];
}

export interface OpcionRequest {
  texto: string;
  correcta: boolean;
}

/** Crear / editar pregunta (A8): mínimo 2 opciones y al menos 1 correcta. */
export interface PreguntaRequest {
  enunciado: string;
  explicacion?: string;
  /** Código del tema (TemaResponse.codigo). Obligatorio. */
  tema: string;
  etiquetaIds?: number[];
  opciones: OpcionRequest[];
}

/** Filtros de GET /preguntas (A6). Los vacíos no se mandan. */
export interface PreguntaFiltro {
  texto?: string;
  tema?: string;
  /** Basta con que la pregunta tenga una de ellas. */
  etiquetas?: number[];
  tipo?: TipoPregunta | '';
  estado?: EstadoPregunta | '';
  minUsos?: number;
  /** Fechas yyyy-MM-dd, ambas incluidas. */
  desde?: string;
  hasta?: string;
}

/** Campos por los que el back deja ordenar el banco. */
export type OrdenPregunta = 'fechaActualizacion' | 'enunciado' | 'vecesUsada' | 'tema';
