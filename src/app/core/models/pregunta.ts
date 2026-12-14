/** Opción CON la marca de correcta: solo ADMIN o en la corrección (U5). */
export interface RespuestaResponse {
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
  /** true si tiene más de una respuesta correcta (se calcula en el back). */
  multiple: boolean;
  respuestas: RespuestaResponse[];
}

export interface RespuestaRequest {
  texto: string;
  correcta: boolean;
}

/** Crear / editar pregunta (A8): mínimo 2 respuestas y al menos 1 correcta. */
export interface PreguntaRequest {
  enunciado: string;
  explicacion?: string;
  respuestas: RespuestaRequest[];
}
