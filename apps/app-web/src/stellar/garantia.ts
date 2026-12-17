// Lecturas de garantía y reputación (por simulación, sin firmar ni cobrar) y
// reglas puras de la rueda. La escritura vive en `circulo.ts`.
import { Account, Address, Contract, TransactionBuilder, rpc, nativeToScVal, scValToNative, xdr } from '@stellar/stellar-sdk';
import { config, passphrase, URL_RPC } from './red';
import { traducirError } from './errores';

const servidor = new rpc.Server(URL_RPC);

async function leer<T>(contrato: string, metodo: string, args: xdr.ScVal[]): Promise<T> {
  try {
    const tx = new TransactionBuilder(new Account(config.admin, '0'), { fee: '100', networkPassphrase: passphrase })
      .addOperation(new Contract(contrato).call(metodo, ...args))
      .setTimeout(60)
      .build();
    const sim = await servidor.simulateTransaction(tx);
    if (rpc.Api.isSimulationError(sim)) throw new Error(sim.error);
    const retval = (sim as rpc.Api.SimulateTransactionSuccessResponse).result?.retval;
    if (retval === undefined) throw new Error('Respuesta vacía de la red');
    return scValToNative(retval) as T;
  } catch (e) {
    throw traducirError(e);
  }
}

/** Garantía bloqueada hoy de una persona en un círculo (0 si no apartó o ya se devolvió), en unidades mínimas. */
export async function leerGarantiaBloqueada(circuloId: number, direccion: string): Promise<bigint> {
  const g = await leer<bigint>(config.contratos.garantia, 'deposito', [
    new Address(config.contratos.circulo).toScVal(),
    nativeToScVal(circuloId, { type: 'u32' }),
    new Address(direccion).toScVal(),
  ]);
  return BigInt(g);
}

/** Score de reputación de una dirección (0 si es nueva). */
export async function leerScore(direccion: string): Promise<number> {
  const h = await leer<{ score: number }>(config.contratos.reputacion, 'historial', [new Address(direccion).toScVal()]);
  return Number(h.score ?? 0);
}

/** Garantía que el contrato bloqueará, en unidades mínimas. */
export async function leerGarantiaRequerida(score: number, cuota: bigint, integrantes: number, posicion: number): Promise<bigint> {
  const g = await leer<bigint>(config.contratos.garantia, 'garantia_requerida', [
    nativeToScVal(score, { type: 'u32' }),
    nativeToScVal(cuota, { type: 'i128' }),
    nativeToScVal(integrantes, { type: 'u32' }),
    nativeToScVal(posicion, { type: 'u32' }),
  ]);
  return BigInt(g);
}

/** Garantía de una dirección en un lugar de la rueda, leyendo score y regla del contrato. */
export async function garantiaParaLugar(direccion: string, cuota: bigint, integrantes: number, posicion: number): Promise<bigint> {
  const score = await leerScore(direccion);
  return leerGarantiaRequerida(score, cuota, integrantes, posicion);
}

/** Límite de exposición por score, en puntos base de una cuota (igual que el contrato). */
export function limiteBps(score: number): bigint {
  if (score < 200) return 5_000n;
  if (score < 500) return 20_000n;
  if (score < 750) return 40_000n;
  return 70_000n;
}

/** Cálculo local de la garantía (espejo del contrato), para pruebas y respaldo. */
export function garantiaLocal(score: number, cuota: bigint, integrantes: number, posicion: number): bigint {
  if (posicion < 0 || posicion >= integrantes || cuota <= 0n) throw new Error('Posición inválida');
  const expuesto = BigInt(integrantes - posicion - 1) * cuota;
  const limite = (cuota * limiteBps(score)) / 10_000n;
  return expuesto > limite ? expuesto - limite : 0n;
}

interface ConParticipantes {
  participantes: { id: string; esYo: boolean; direccion?: string | null }[];
}

/**
 * Lugar en la rueda: el orden de entrada (la persona que creó el círculo es 0).
 * `quien` es el id de la cuenta o 'yo'. Devuelve -1 si no está.
 */
export function posicionEnRueda(circulo: ConParticipantes, quien: string = 'yo'): number {
  return circulo.participantes.findIndex((p) => (quien === 'yo' ? p.esYo : p.id === quien));
}
