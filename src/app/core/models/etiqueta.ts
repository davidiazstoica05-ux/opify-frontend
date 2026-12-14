import { ColorEtiqueta } from './enums';

export interface EtiquetaResponse {
  id: number;
  nombre: string;
  color: ColorEtiqueta;
}

export interface EtiquetaRequest {
  nombre: string;
  color: ColorEtiqueta;
}
