import { Pipe, PipeTransform } from '@angular/core';

export interface Trozo {
  texto: string;
  marcado: boolean;
}

/**
 * Sin tildes ni mayúsculas, como busca el back. Va letra a letra para que la posición
 * de cada carácter sea la misma que en el texto original.
 */
function normalizar(texto: string): string {
  return texto
    .split('')
    .map((letra) => letra.normalize('NFD').charAt(0).toLowerCase().charAt(0))
    .join('');
}

/** Parte el texto en trozos y marca los que coinciden con el término buscado. */
export function resaltar(texto: string, termino: string): Trozo[] {
  const buscado = normalizar(termino.trim());
  if (!buscado) {
    return [{ texto, marcado: false }];
  }
  const normalizado = normalizar(texto);
  const trozos: Trozo[] = [];
  let inicio = 0;
  let hallado = normalizado.indexOf(buscado);
  while (hallado !== -1) {
    if (hallado > inicio) {
      trozos.push({ texto: texto.slice(inicio, hallado), marcado: false });
    }
    inicio = hallado + buscado.length;
    trozos.push({ texto: texto.slice(hallado, inicio), marcado: true });
    hallado = normalizado.indexOf(buscado, inicio);
  }
  if (inicio < texto.length) {
    trozos.push({ texto: texto.slice(inicio), marcado: false });
  }
  return trozos;
}

/** En la plantilla: un <span> por trozo, para que no aparezcan espacios entre ellos. */
@Pipe({ name: 'resaltar' })
export class ResaltarPipe implements PipeTransform {
  transform(texto: string, termino: string): Trozo[] {
    return resaltar(texto, termino);
  }
}
