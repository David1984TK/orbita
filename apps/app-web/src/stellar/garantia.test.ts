import { describe, expect, it } from 'vitest';
import { garantiaLocal, posicionEnRueda } from './garantia';

const c = {
  participantes: [
    { id: 'a', esYo: false, direccion: 'GA' },
    { id: 'b', esYo: true, direccion: 'GB' },
    { id: 'c', esYo: false, direccion: null },
  ],
};

describe('posicionEnRueda', () => {
  it('usa el orden de entrada; el organizador es 0', () => {
    expect(posicionEnRueda(c)).toBe(1);
    expect(posicionEnRueda(c, 'a')).toBe(0);
    expect(posicionEnRueda(c, 'c')).toBe(2);
  });
  it('devuelve -1 si no está', () => {
    expect(posicionEnRueda(c, 'z')).toBe(-1);
    expect(posicionEnRueda({ participantes: [{ id: 'a', esYo: false }] })).toBe(-1);
  });
});

describe('garantiaLocal', () => {
  it('posición 0, 5 personas, cuota 500, score nuevo: 4*500 - 250', () => {
    expect(garantiaLocal(0, 500n, 5, 0)).toBe(1750n);
  });
  it('nunca es negativa y la última posición no pone nada', () => {
    expect(garantiaLocal(900, 500n, 5, 4)).toBe(0n);
    expect(garantiaLocal(900, 500n, 3, 0)).toBe(0n);
  });
  it('rechaza posiciones inválidas', () => {
    expect(() => garantiaLocal(0, 500n, 5, 5)).toThrow();
  });
});
