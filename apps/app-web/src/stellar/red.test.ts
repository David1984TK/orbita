import { describe, expect, it } from 'vitest';
import { pesosAUnidades, unidadesAPesos } from './red';
import { traducirError } from './errores';
import { config } from './red';
import { Keypair } from '@stellar/stellar-sdk';
import { llaveDeDesarrollo, LlaveDeDesarrolloNoPermitida } from './llaveDeDesarrollo';

describe('conversión de pesos', () => {
  it('600 pesos son 6_000_000_000 unidades', () => {
    expect(pesosAUnidades(600)).toBe(6_000_000_000n);
    expect(pesosAUnidades('600')).toBe(6_000_000_000n);
  });
  it('conserva los decimales sin perder precisión', () => {
    expect(pesosAUnidades('0.1')).toBe(1_000_000n);
    expect(pesosAUnidades('12.5')).toBe(125_000_000n);
    expect(pesosAUnidades('0.0000001')).toBe(1n);
    expect(pesosAUnidades(0.1)).toBe(1_000_000n);
  });
  it('rechaza montos inválidos', () => {
    expect(() => pesosAUnidades('abc')).toThrow();
    expect(() => pesosAUnidades('-5')).toThrow();
    expect(() => pesosAUnidades('1.00000001')).toThrow();
  });
  it('ida y vuelta', () => {
    for (const t of ['0', '1', '600', '12.5', '0.0000001', '4999.9999999']) {
      expect(unidadesAPesos(pesosAUnidades(t))).toBe(t);
    }
    expect(unidadesAPesos(9_007_199_254_740_993n * 10n)).toBe('9007199254.740993');
  });
});

describe('traducción de errores', () => {
  it('traduce errores del contrato a español sin jerga', () => {
    const e = traducirError(new Error('HostError: Error(Contract, #10)'));
    expect(e.codigo).toBe('YaAporto');
    expect(e.numero).toBe(10);
    expect(e.message).toMatch(/aportación/);
  });
  it('ningún mensaje usa palabras técnicas prohibidas', () => {
    for (let n = 1; n <= 16; n++) {
      const m = traducirError(new Error(`Error(Contract, #${n})`)).message;
      expect(m).not.toMatch(/wallet|gas|xlm|semilla|blockchain/i);
    }
  });
  it('errores desconocidos y de red', () => {
    expect(traducirError(new Error('Failed to fetch')).codigo).toBe('Red');
    expect(traducirError(new Error('Error(Contract, #99)')).codigo).toBe('Contrato');
    expect(traducirError('raro').codigo).toBe('Desconocido');
  });
});

describe('el error #10 es ambiguo (círculo: YaAporto; token: saldo)', () => {
  const marca = (c: string) => `HostError: Error(Contract, #10) [falla en: ${c}]`;
  it('si lo emitió el token, es saldo insuficiente', () => {
    const e = traducirError(new Error(marca(config.token.contrato)), { metodo: 'aportar' });
    expect(e.codigo).toBe('SaldoInsuficiente');
    expect(e.message).toMatch(/saldo/i);
  });
  it('si lo emitió el círculo, es YaAporto', () => {
    const e = traducirError(new Error(marca(config.contratos.circulo)), { metodo: 'aportar' });
    expect(e.codigo).toBe('YaAporto');
  });
  it('sin dato del contrato: unirse y crear_circulo lo leen como saldo; aportar como YaAporto', () => {
    const txt = 'HostError: Error(Contract, #10)';
    expect(traducirError(new Error(txt), { metodo: 'unirse' }).codigo).toBe('SaldoInsuficiente');
    expect(traducirError(new Error(txt), { metodo: 'crear_circulo' }).codigo).toBe('SaldoInsuficiente');
    expect(traducirError(new Error(txt), { metodo: 'aportar' }).codigo).toBe('YaAporto');
    expect(traducirError(new Error(txt)).codigo).toBe('YaAporto');
  });
  it('otro error del token no se confunde con uno del círculo', () => {
    const e = traducirError(new Error(`Error(Contract, #13) [falla en: ${config.token.contrato}]`));
    expect(e.codigo).toBe('Contrato');
  });
});

describe('llave de desarrollo', () => {
  it('se niega fuera de testnet', () => {
    expect(() => llaveDeDesarrollo({ memoria: true, red: 'mainnet' })).toThrow(LlaveDeDesarrolloNoPermitida);
  });
  it('en testnet crea una dirección G y firma', () => {
    const k = llaveDeDesarrollo({ memoria: true, red: 'testnet' });
    expect(k.direccion()).toMatch(/^G[A-Z2-7]{55}$/);
  });
});

describe('firmarMensaje', () => {
  it('la firma verifica con la llave pública', async () => {
    const k = llaveDeDesarrollo({ memoria: true });
    const texto = 'reto de un solo uso ñ';
    const firma = await k.firmarMensaje(texto);
    const ok = Keypair.fromPublicKey(k.direccion()).verify(Buffer.from(texto, 'utf8'), Buffer.from(firma, 'base64'));
    expect(ok).toBe(true);
    expect(Keypair.fromPublicKey(k.direccion()).verify(Buffer.from('otro'), Buffer.from(firma, 'base64'))).toBe(false);
  });
});
