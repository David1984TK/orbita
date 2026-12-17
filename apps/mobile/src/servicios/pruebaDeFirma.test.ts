import { Account, Keypair, TransactionBuilder } from '@stellar/stellar-sdk';
import type { Firmante } from './firmante';
import { ErrorDePrueba, pruebaDeFirma, traducirErrorDePrueba } from './pruebaDeFirma';
import { passphrase } from './red';

const mockServidor = {
  getAccount: jest.fn(),
  simulateTransaction: jest.fn(),
  sendTransaction: jest.fn(),
  getTransaction: jest.fn(),
};

jest.mock('@stellar/stellar-sdk', () => {
  const real = jest.requireActual('@stellar/stellar-sdk');
  return {
    ...real,
    rpc: {
      ...real.rpc,
      Server: jest.fn(() => mockServidor),
      Api: {
        ...real.rpc.Api,
        isSimulationError: (s: { error?: string }) => 'error' in s,
      },
      assembleTransaction: (tx: { toXDR(): string }) => ({ build: () => tx }),
    },
  };
});

const par = Keypair.random();
const firmante: Firmante = {
  direccion: () => par.publicKey(),
  firmarMensaje: async () => '',
  firmarTransaccion: async (xdr, pass) => {
    const tx = TransactionBuilder.fromXDR(xdr, pass);
    tx.sign(par);
    return tx.toXDR();
  },
};
const sinEspera = { esperar: async () => {} };

beforeEach(() => {
  jest.clearAllMocks();
  mockServidor.getAccount.mockImplementation(async () => new Account(par.publicKey(), '1'));
  mockServidor.simulateTransaction.mockResolvedValue({ result: {} });
  mockServidor.sendTransaction.mockResolvedValue({ status: 'PENDING', hash: 'abc' });
  mockServidor.getTransaction.mockResolvedValue({ status: 'SUCCESS', ledger: 42 });
});

describe('traducirErrorDePrueba', () => {
  it.each([
    ['Contract, #10', 'cuenta'],
    ['op_no_trust', 'cuenta'],
    ['Network request failed', 'red'],
    ['Se agotó el tiempo (timeout)', 'tiempo'],
    ['balance raro', 'otro'],
    ['cualquier otra cosa', 'otro'],
  ])('%s -> %s', (texto, tipo) => {
    const e = traducirErrorDePrueba(new Error(texto));
    expect(e.tipo).toBe(tipo);
    expect(e.detalle).toBe(texto);
  });

  it('el error de cuenta pide preparar de nuevo', () => {
    expect(traducirErrorDePrueba(new Error('Contract, #10')).message).toBe(
      'Tu cuenta de prueba no está lista. Toca "Preparar de nuevo" e inténtalo otra vez.',
    );
  });

  it('deja pasar un ErrorDePrueba tal cual', () => {
    const e = new ErrorDePrueba('x', 'red');
    expect(traducirErrorDePrueba(e)).toBe(e);
  });
});

describe('pruebaDeFirma', () => {
  it('éxito', async () => {
    const r = await pruebaDeFirma(firmante, sinEspera);
    expect(r.hash).toBe('abc');
    expect(r.ledger).toBe(42);
    expect(mockServidor.sendTransaction).toHaveBeenCalledTimes(1);
  });

  it('reintenta tras TRY_AGAIN_LATER y luego tiene éxito', async () => {
    mockServidor.sendTransaction
      .mockResolvedValueOnce({ status: 'TRY_AGAIN_LATER', hash: 'x' })
      .mockResolvedValueOnce({ status: 'PENDING', hash: 'abc' });
    const alReintentar = jest.fn();
    const r = await pruebaDeFirma(firmante, { ...sinEspera, alReintentar });
    expect(r.hash).toBe('abc');
    expect(mockServidor.sendTransaction).toHaveBeenCalledTimes(2);
    expect(alReintentar).toHaveBeenCalledWith(1);
  });

  it('un error de simulación no se reintenta', async () => {
    mockServidor.simulateTransaction.mockResolvedValue({ error: 'HostError: Error(Contract, #10)' });
    await expect(pruebaDeFirma(firmante, sinEspera)).rejects.toMatchObject({ tipo: 'cuenta' });
    expect(mockServidor.simulateTransaction).toHaveBeenCalledTimes(1);
  });

  it('un error de red al sondear no aborta', async () => {
    mockServidor.getTransaction
      .mockRejectedValueOnce(new Error('Network request failed'))
      .mockResolvedValueOnce({ status: 'NOT_FOUND' })
      .mockResolvedValueOnce({ status: 'SUCCESS', ledger: 7 });
    const r = await pruebaDeFirma(firmante, sinEspera);
    expect(r.ledger).toBe(7);
  });

  it('un error de red al consultar la cuenta se reintenta y al agotarse es de tipo red', async () => {
    mockServidor.getAccount.mockRejectedValue(new Error('Network request failed'));
    await expect(pruebaDeFirma(firmante, sinEspera)).rejects.toMatchObject({ tipo: 'red' });
    expect(mockServidor.getAccount).toHaveBeenCalledTimes(3);
  });

  it('una llamada que no responde se corta por tiempo y es reintentable', async () => {
    jest.useFakeTimers();
    try {
      mockServidor.getAccount.mockImplementation(() => new Promise(() => {}));
      const p = pruebaDeFirma(firmante, sinEspera);
      const visto = p.catch((e) => e);
      await jest.advanceTimersByTimeAsync(70_000);
      const e = await visto;
      expect(e.tipo).toBe('tiempo');
      expect(mockServidor.getAccount).toHaveBeenCalledTimes(3);
    } finally {
      jest.useRealTimers();
    }
  });
});
