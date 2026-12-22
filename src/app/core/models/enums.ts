/**
 * Enums de la API. En el back son enums de Java que viajan como texto,
 * así que aquí los representamos como uniones de literales.
 */
export type Rol = 'USER' | 'ADMIN';

export type PenalizacionFallo = 'NINGUNA' | 'UN_CUARTO' | 'UN_TERCIO' | 'MEDIA';

export type ColorEtiqueta = 'VERDE' | 'AZUL' | 'TURQUESA' | 'GRIS' | 'NARANJA' | 'ROJO';

export type EstadoRealizacion = 'EN_CURSO' | 'FINALIZADA';

/** Tamaño del test por número de preguntas: CORTO hasta 10, MEDIO 11-20, LARGO más de 20. */
export type Tamano = 'CORTO' | 'MEDIO' | 'LARGO';

/** UNICA: una sola respuesta correcta; MULTIPLE: varias. */
export type TipoPregunta = 'UNICA' | 'MULTIPLE';

/** USADA: está en algún test; HUERFANA: en ninguno. */
export type EstadoPregunta = 'USADA' | 'HUERFANA';
