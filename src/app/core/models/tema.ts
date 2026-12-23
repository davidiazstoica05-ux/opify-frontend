/** Tema del temario. Lo da GET /temas y va dentro de cada pregunta. */
export interface TemaResponse {
  codigo: string;
  numero: number;
  nombre: string;
}
