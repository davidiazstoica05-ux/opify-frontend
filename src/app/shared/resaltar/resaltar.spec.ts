import { resaltar } from './resaltar';

describe('resaltar', () => {
  it('sin término devuelve el texto entero sin marcar', () => {
    expect(resaltar('El plazo', '  ')).toEqual([{ texto: 'El plazo', marcado: false }]);
  });

  it('marca todas las apariciones sin mirar mayúsculas ni tildes', () => {
    expect(resaltar('Órgano y organo', 'órgano')).toEqual([
      { texto: 'Órgano', marcado: true },
      { texto: ' y ', marcado: false },
      { texto: 'organo', marcado: true },
    ]);
  });
});
