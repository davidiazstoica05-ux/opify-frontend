import { UsuarioResponse } from './usuario';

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

/** Un punto de la gráfica del panel (A1): realizaciones iniciadas ese día. */
export interface RealizacionesDia {
  /** Solo el día, sin hora: "2026-12-18". */
  fecha: string;
  total: number;
}

/** Una fila de "Tests más realizados" del panel (A1). */
export interface TestMasRealizado {
  testId: number;
  nombre: string;
  total: number;
}

/** Datos del panel de administración (A1). "Mes" es el mes natural, desde el día 1. */
export interface AdminResumenResponse {
  totalUsuarios: number;
  usuariosNuevosMes: number;
  totalTests: number;
  testsPublicados: number;
  totalPreguntas: number;
  mediaOpciones: number;
  totalRealizaciones: number;
  realizacionesMes: number;
  /** Sobre 10. null si este mes no hay ninguna realización finalizada. */
  notaMediaMes: number | null;
  /** Siempre 14 días, del más antiguo a hoy, con 0 en los días sin actividad. */
  realizacionesPorDia: RealizacionesDia[];
  /** Máximo 4, de mayor a menor. */
  testsMasRealizados: TestMasRealizado[];
  /** Máximo 3, los más recientes primero. */
  ultimosUsuarios: UsuarioResponse[];
}
