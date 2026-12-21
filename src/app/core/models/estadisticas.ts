import { TestResumenResponse } from './test';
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
  /** % de preguntas acertadas en los tests con esa etiqueta. */
  porcentajeAciertos: number;
}

/** Una fila de "Tests a reforzar" (U1). */
export interface TestAReforzar {
  testId: number;
  testNombre: string;
  intentos: number;
  notaMedia: number;
}

/**
 * Estadísticas del usuario (U1, U8). "Ventana" = las realizaciones que se tienen en cuenta
 * (últimas N finalizadas o últimos N días); todo se calcula sobre ella salvo
 * realizacionesEsteMes y testsPendientes.
 */
export interface EstadisticasResponse {
  /** Finalizadas de la ventana. */
  totalRealizaciones: number;
  /** En curso de la ventana (con ultimas siempre 0). */
  realizacionesEnCurso: number;
  /** Empezadas este mes natural, de cualquier estado. */
  realizacionesEsteMes: number;
  notaMedia: number;
  /** Nota media del periodo anterior de la misma duración. null con ultimas o sin datos. */
  notaMediaAnterior: number | null;
  mejorNota: number;
  /** Test de la mejor nota. null si no hay realizaciones. */
  mejorNotaTest: string | null;
  aciertosTotales: number;
  fallosTotales: number;
  enBlancoTotales: number;
  /** Duración media de las finalizadas, en minutos. */
  tiempoMedioMinutos: number;
  evolucion: PuntoEvolucion[];
  porEtiqueta: EstadisticaEtiqueta[];
  /** Los 3 tests con la nota media más baja de la ventana. */
  testsAReforzar: TestAReforzar[];
  /** Hasta 3 tests publicados sin aprobar o sin hacer ("Sigue practicando"). */
  testsPendientes: TestResumenResponse[];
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
