/** Respuesta paginada de la API (PageResponse<T> en el back). */
export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

/** Error de campo dentro de un 400 de validación. */
export interface ErrorCampo {
  campo: string;
  mensaje: string;
}

/**
 * Formato de TODOS los errores de la API (Problem Details, RFC 9457).
 * Lo recibiréis en `error.error` dentro del callback de error de HttpClient.
 */
export interface ProblemDetail {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance?: string;
  /** Solo en errores de validación (400). */
  errores?: ErrorCampo[];
}

/** Parámetros de paginación que aceptan los listados: ?page=0&size=10&sort=nombre,asc */
export interface PageParams {
  page?: number;
  size?: number;
  sort?: string;
}
