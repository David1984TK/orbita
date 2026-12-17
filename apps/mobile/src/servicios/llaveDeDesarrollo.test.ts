import { Account, Keypair, Operation, TransactionBuilder } from '@stellar/stellar-sdk';
import { PASSPHRASE_TESTNET } from './red';
import { llaveDeDesarrollo, LlaveDeDesarrolloNoPermitida, olvidarLlaveDeDesarrollo, CLAVE_LLAVE } from './llaveDeDesarrollo';

const mockAlmacen = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (k: string) => mockAlmacen.get(k) ?? null),
  setItemAsync: jest.fn(async (k: string, v: string) => void mockAlmacen.set(k, v)),
  deleteItemAsync: jest.fn(async (k: string) => void mockAlmacen.delete(k)),
}));

beforeEach(() => mockAlmacen.clear());

describe('llave de desarrollo', () => {
  it('la crea una vez y después recupera la misma', async () => {
    const a = await llaveDeDesarrollo();
    expect(a.direccion()).toMatch(/^G[A-Z2-7]{55}$/);
    expect(mockAlmacen.has(CLAVE_LLAVE)).toBe(true);
    const b = await llaveDeDesarrollo();
    expect(b.direccion()).toBe(a.direccion());
  });

  it('olvidarla borra la guardada', async () => {
    const a = await llaveDeDesarrollo();
    await olvidarLlaveDeDesarrollo();
    expect((await llaveDeDesarrollo()).direccion()).not.toBe(a.direccion());
  });

  it('en memoria no toca el almacén', async () => {
    await llaveDeDesarrollo({ memoria: true });
    expect(mockAlmacen.size).toBe(0);
  });

  it('falla fuera de testnet', async () => {
    await expect(llaveDeDesarrollo({ red: 'mainnet' })).rejects.toBeInstanceOf(LlaveDeDesarrolloNoPermitida);
    expect(mockAlmacen.size).toBe(0);
  });

  it('falla fuera de desarrollo (__DEV__ falso)', async () => {
    await expect(llaveDeDesarrollo({ esDesarrollo: false })).rejects.toBeInstanceOf(LlaveDeDesarrolloNoPermitida);
    expect(mockAlmacen.size).toBe(0);
  });

  it('firmarMensaje produce una firma que Keypair.verify acepta', async () => {
    const k = await llaveDeDesarrollo({ memoria: true });
    const texto = 'Órbita: demuestro que esta cuenta es mía ✓';
    const firma = await k.firmarMensaje(texto);
    const bytes = Uint8Array.from(atob(firma), (c) => c.charCodeAt(0));
    const par = Keypair.fromPublicKey(k.direccion());
    expect(par.verify(new TextEncoder().encode(texto) as never, bytes as never)).toBe(true);
    expect(par.verify(new TextEncoder().encode('otro') as never, bytes as never)).toBe(false);
  });

  describe('firmarTransaccion', () => {
    const construir = (pass: string) =>
      new TransactionBuilder(new Account(Keypair.random().publicKey(), '1'), { fee: '100', networkPassphrase: pass })
        .addOperation(Operation.bumpSequence({ bumpTo: '10' }))
        .setTimeout(60)
        .build()
        .toXDR();

    it('rechaza la red pública', async () => {
      const k = await llaveDeDesarrollo({ memoria: true });
      const pass = 'Public Global Stellar Network ; September 2015';
      await expect(k.firmarTransaccion(construir(pass), pass)).rejects.toBeInstanceOf(LlaveDeDesarrolloNoPermitida);
    });

    it('firma en testnet con una sola firma', async () => {
      const k = await llaveDeDesarrollo({ memoria: true });
      const firmada = await k.firmarTransaccion(construir(PASSPHRASE_TESTNET), PASSPHRASE_TESTNET);
      const tx = TransactionBuilder.fromXDR(firmada, PASSPHRASE_TESTNET);
      expect(tx.signatures).toHaveLength(1);
    });
  });
});
