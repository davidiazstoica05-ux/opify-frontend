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
  /** true si tiene más de una respuesta correcta (se calcula en el back). */
  multiple: boolean;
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
  opciones: OpcionRequest[];
}
