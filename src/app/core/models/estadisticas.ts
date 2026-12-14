/** Un punto de la gráfica de evolución (U8). */
export interface PuntoEvolucion {
  fecha: string;
  nota: number;
  testNombre: string;
}

/** Una barra de la gráfica por etiqueta (U8). */
export interface EstadisticaEtiqueta {
  etiqueta: string;
  realizaciones: number;
  notaMedia: number;
}

/** Estadísticas del usuario (U1, U8). */
export interface EstadisticasResponse {
  totalRealizaciones: number;
  notaMedia: number;
  mejorNota: number;
  aciertosTotales: number;
  fallosTotales: number;
  enBlancoTotales: number;
  evolucion: PuntoEvolucion[];
  porEtiqueta: EstadisticaEtiqueta[];
}

/** Contadores del panel de administración (A1). */
export interface AdminResumenResponse {
  totalUsuarios: number;
  totalTests: number;
  testsPublicados: number;
  totalPreguntas: number;
  totalRealizaciones: number;
}
