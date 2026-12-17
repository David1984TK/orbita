import { RequestType } from '@blend-capital/blend-sdk';
import { describe, expect, it } from 'vitest';
import { BLEND_TESTNET, armarPeticion, aUnidades, deUnidades, enlaceTx } from './blend.js';

describe('montos', () => {
  it('convierte a unidades de 7 decimales', () => {
    expect(aUnidades('1')).toBe(10_000_000n);
    expect(aUnidades('1.5')).toBe(15_000_000n);
    expect(aUnidades('0.0000001')).toBe(1n);
  });
  it('rechaza montos inválidos', () => {
    for (const m of ['0', '-1', '1.12345678', 'abc', '', '1,5']) expect(() => aUnidades(m)).toThrow();
  });
  it('ida y vuelta', () => {
    expect(deUnidades(15_000_000n)).toBe('1.5');
    expect(deUnidades(0n)).toBe('0');
    expect(deUnidades(1n)).toBe('0.0000001');
    expect(deUnidades(aUnidades('123.4567'))).toBe('123.4567');
  });
});

describe('armarPeticion', () => {
  it('depósito = Supply sin préstamo', () => {
    expect(armarPeticion('depositar', BLEND_TESTNET.xlm, '10')).toEqual({
      request_type: RequestType.Supply,
      address: BLEND_TESTNET.xlm,
      amount: 100_000_000n,
    });
  });
  it('retiro parcial y total', () => {
    expect(armarPeticion('retirar', BLEND_TESTNET.xlm, '2').request_type).toBe(RequestType.Withdraw);
    expect(armarPeticion('retirar', BLEND_TESTNET.xlm, '0.0000001').amount).toBe(1n);
  });
  it('enlace al explorador de testnet', () => {
    expect(enlaceTx('abc')).toBe('https://stellar.expert/explorer/testnet/tx/abc');
  });
});
