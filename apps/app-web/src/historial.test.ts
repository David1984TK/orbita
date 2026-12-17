import { describe, expect, it } from 'vitest';
import { claveDeHistorial, guardarHash, leerHashes } from './historial';

const memoria = () => {
  const d = new Map<string, string>();
  return { getItem: (k: string) => d.get(k) ?? null, setItem: (k: string, v: string) => void d.set(k, v), d };
};

describe('hashes del historial', () => {
  it('sin nada guardado devuelve vacío', () => {
    expect(leerHashes(3, memoria())).toEqual({ aportes: {}, cobros: {}, garantias: {} });
  });
  it('guarda y lee aportes y cobros por ronda, en la clave del círculo', () => {
    const m = memoria();
    guardarHash(3, 'aporte', 0, 'aa', m);
    guardarHash(3, 'aporte', 1, 'bb', m);
    guardarHash(3, 'cobro', 1, 'cc', m);
    expect(m.d.has('orbita.historial.3')).toBe(true);
    expect(claveDeHistorial(3)).toBe('orbita.historial.3');
    expect(leerHashes(3, m)).toEqual({ aportes: { '0': 'aa', '1': 'bb' }, cobros: { '1': 'cc' }, garantias: {} });
    expect(leerHashes(4, m)).toEqual({ aportes: {}, cobros: {}, garantias: {} });
  });
  it('no sobrescribe un hash ya guardado de esa ronda y tipo', () => {
    const m = memoria();
    guardarHash(1, 'aporte', 0, 'primero', m);
    guardarHash(1, 'aporte', 0, 'segundo', m);
    guardarHash(1, 'cobro', 0, 'otro', m);
    expect(leerHashes(1, m)).toEqual({ aportes: { '0': 'primero' }, cobros: { '0': 'otro' }, garantias: {} });
  });
  it('guarda un solo hash de garantía por círculo y no lo pisa', () => {
    const m = memoria();
    guardarHash(1, 'garantia', 0, 'g1', m);
    guardarHash(1, 'garantia', 0, 'g2', m);
    expect(leerHashes(1, m).garantias).toEqual({ '0': 'g1' });
  });
  it('ignora datos corruptos', () => {
    const m = memoria();
    m.setItem('orbita.historial.1', '{no es json');
    expect(leerHashes(1, m)).toEqual({ aportes: {}, cobros: {}, garantias: {} });
    m.setItem('orbita.historial.2', JSON.stringify({ aportes: { '0': 5, '1': 'ok' }, cobros: 'x' }));
    expect(leerHashes(2, m)).toEqual({ aportes: { '1': 'ok' }, cobros: {}, garantias: {} });
  });
  it('no truena si el almacenamiento falla al escribir', () => {
    expect(() => guardarHash(1, 'cobro', 0, 'h', { getItem: () => null, setItem: () => { throw new Error('lleno'); } })).not.toThrow();
  });
});
