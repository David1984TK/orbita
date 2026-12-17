import { Keypair } from '@stellar/stellar-sdk';
import { llaveDeDesarrollo, LlaveDeDesarrolloNoPermitida, olvidarLlaveDeDesarrollo, CLAVE_LLAVE } from './llaveDeDesarrollo';

const almacen = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (k: string) => almacen.get(k) ?? null),
  setItemAsync: jest.fn(async (k: string, v: string) => void almacen.set(k, v)),
  deleteItemAsync: jest.fn(async (k: string) => void almacen.delete(k)),
}));

beforeEach(() => almacen.clear());

describe('llave de desarrollo', () => {
  it('la crea una vez y después recupera la misma', async () => {
    const a = await llaveDeDesarrollo();
    expect(a.direccion()).toMatch(/^G[A-Z2-7]{55}$/);
    expect(almacen.has(CLAVE_LLAVE)).toBe(true);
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
    expect(almacen.size).toBe(0);
  });

  it('falla fuera de testnet', async () => {
    await expect(llaveDeDesarrollo({ red: 'mainnet' })).rejects.toBeInstanceOf(LlaveDeDesarrolloNoPermitida);
    expect(almacen.size).toBe(0);
  });

  it('falla fuera de desarrollo (__DEV__ falso)', async () => {
    await expect(llaveDeDesarrollo({ esDesarrollo: false })).rejects.toBeInstanceOf(LlaveDeDesarrolloNoPermitida);
    expect(almacen.size).toBe(0);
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
});
