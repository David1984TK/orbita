// Operaciones del contrato `circulo` (Soroban, testnet). Cada escritura:
// construye la llamada, la simula/prepara en el RPC, la firma con el `Firmante`,
// la envía y espera la confirmación. Los errores salen como `ErrorDeOrbita`.
import {
  Account,
  Address,
  Contract,
  TransactionBuilder,
  rpc,
  nativeToScVal,
  scValToNative,
  StrKey,
  xdr,
} from '@stellar/stellar-sdk';
import type { Firmante } from './firmante';
import { config, passphrase, pesosAUnidades, URL_RPC } from './red';
import { ErrorDeOrbita, MARCA_FALLA, traducirError } from './errores';

export type EstadoCirculo = 'Formando' | 'Activo' | 'Completado';
export type TipoPago = 'ATiempo' | 'Tarde' | 'Cubierto';

export interface Circulo {
  organizador: string;
  token: string;
  /** En unidades mínimas (7 decimales). Usa `unidadesAPesos` para mostrarla. */
  cuota: bigint;
  integrantes: number;
  /** posición de la rueda (0..n-1, base cero como en el contrato) -> dirección. */
  posiciones: Record<number, string>;
  estado: EstadoCirculo;
  /** Segundos Unix; 0 mientras está formándose. */
  inicio: number;
  ronda: number;
}

export interface Integrante {
  posicion: number;
  deuda: bigint;
  incumplio: boolean;
}

export interface ResultadoEscritura {
  hash: string;
}

const servidor = new rpc.Server(URL_RPC);
const TIEMPO_LIMITE_MS = 60_000;

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));
const u32 = (n: number) => nativeToScVal(n, { type: 'u32' });
const dir = (a: string) => new Address(a).toScVal();

/** Cuenta existente para simular lecturas (las lecturas no firman ni cobran). */
const CUENTA_LECTURA = config.admin;

async function simular(contrato: string, metodo: string, args: xdr.ScVal[], fuente?: string) {
  const cuenta = fuente ? await servidor.getAccount(fuente) : new Account(CUENTA_LECTURA, '0');
  const tx = new TransactionBuilder(cuenta, { fee: '100', networkPassphrase: passphrase })
    .addOperation(new Contract(contrato).call(metodo, ...args))
    .setTimeout(60)
    .build();
  return { tx, sim: await servidor.simulateTransaction(tx) };
}

/**
 * Texto del error de una simulación fallida, con la dirección del contrato que
 * emitió el evento `error` (`[falla en: C...]`). El mensaje del RPC por sí solo
 * no dice si falló el círculo o el token, y ambos pueden devolver `#10`.
 */
export function textoDeFallo(sim: rpc.Api.SimulateTransactionErrorResponse): string {
  let contrato: string | null = null;
  try {
    for (const e of (sim.events ?? []) as unknown as Array<{ event?: any }>) {
      const id: Uint8Array | undefined = e.event?.contractId?.value;
      const topics: xdr.ScVal[] = e.event?.body?.v0?.topics ?? [];
      if (id && topics.some((t) => scValToNative(t) === 'error')) {
        contrato = StrKey.encodeContract(id as Buffer);
        break;
      }
    }
  } catch {
    contrato = null;
  }
  return contrato ? `${sim.error} [${MARCA_FALLA}${contrato}]` : sim.error;
}

async function leer<T>(contrato: string, metodo: string, args: xdr.ScVal[]): Promise<T> {
  try {
    const { sim } = await simular(contrato, metodo, args);
    if (rpc.Api.isSimulationError(sim)) throw new Error(textoDeFallo(sim));
    const retval = (sim as rpc.Api.SimulateTransactionSuccessResponse).result?.retval;
    return (retval === undefined ? undefined : scValToNative(retval)) as T;
  } catch (e) {
    throw traducirError(e, { metodo });
  }
}

async function escribir(
  firmante: Firmante,
  contrato: string,
  metodo: string,
  args: xdr.ScVal[],
  alEnviar?: (hash: string) => void,
): Promise<{ hash: string; retval?: xdr.ScVal }> {
  const REINTENTOS = 2;
  let ultimo: Error = new Error('Sin intentos');
  try {
    for (let intento = 0; intento <= REINTENTOS; intento++) {
      if (intento > 0) await esperar(2000 + Math.random() * 2000);
      try {
        return await enviarUnaVez(firmante, contrato, metodo, args, alEnviar);
      } catch (e) {
        if (!(e instanceof Reintentable) || intento === REINTENTOS) throw e instanceof Reintentable ? new Error(e.message) : e;
        ultimo = e;
        console.warn(`[orbita] ${metodo}: reintento ${intento + 1}/${REINTENTOS}`, e.message);
      }
    }
    throw ultimo;
  } catch (e) {
    const err = traducirError(e, { metodo });
    if (err.codigo === 'Desconocido') console.warn(`[orbita] ${metodo} falló`, err.detalle ?? e);
    throw err;
  }
}

/** Fallo de la red o del ledger que no es lógica del contrato: vale la pena volver a simular y enviar. */
class Reintentable extends Error {}

async function enviarUnaVez(
  firmante: Firmante,
  contrato: string,
  metodo: string,
  args: xdr.ScVal[],
  alEnviar?: (hash: string) => void,
): Promise<{ hash: string; retval?: xdr.ScVal }> {
  const origen = firmante.direccion();
  const cuenta = await servidor.getAccount(origen); // secuencia fresca en cada intento
  const tx = new TransactionBuilder(cuenta, { fee: '1000000', networkPassphrase: passphrase })
    .addOperation(new Contract(contrato).call(metodo, ...args))
    .setTimeout(120)
    .build();
  const sim = await servidor.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) throw new Error(textoDeFallo(sim)); // lógica del contrato: no se reintenta
  const preparada = rpc.assembleTransaction(tx, sim).build();
  const firmada = await firmante.firmarTransaccion(preparada.toXDR(), passphrase);
  const envio = await servidor.sendTransaction(TransactionBuilder.fromXDR(firmada, passphrase));
  if (envio.status === 'ERROR' || envio.status === 'TRY_AGAIN_LATER') {
    const resultado = safeBase64(envio.errorResult);
    throw new Reintentable(`Envío rechazado: status=${envio.status} resultXdr=${resultado}`);
  }
  alEnviar?.(envio.hash);
  const limite = Date.now() + TIEMPO_LIMITE_MS;
  while (Date.now() < limite) {
    const r = await servidor.getTransaction(envio.hash);
    if (r.status === rpc.Api.GetTransactionStatus.SUCCESS) return { hash: envio.hash, retval: r.returnValue };
    if (r.status === rpc.Api.GetTransactionStatus.FAILED) {
      const resultado = safeBase64((r as { resultXdr?: unknown }).resultXdr);
      throw new Reintentable(`Transacción fallida ${envio.hash} status=FAILED resultXdr=${resultado}`);
    }
    await esperar(1500);
  }
  throw new Error('Se agotó el tiempo de espera de la confirmación (timeout).');
}

function safeBase64(x: unknown): string {
  try {
    const o = x as { toXDR?: (f: string) => string } | undefined;
    return o?.toXDR ? o.toXDR('base64') : String(x ?? '');
  } catch {
    return '';
  }
}

const circuloId = (id: number) => u32(id);
const C = () => config.contratos.circulo;

// ---------- Escrituras ----------

export async function crearCirculo(
  firmante: Firmante,
  p: { cuotaPesos: string | number; integrantes: number; posicion: number },
  /** Se llama en cuanto la red acepta la transacción, antes de esperar la confirmación. */
  alEnviar?: (hash: string) => void,
): Promise<{ circuloId: number; hash: string }> {
  const cuota = pesosAUnidades(p.cuotaPesos);
  if (cuota <= 0n) throw traducirError(new Error('Error(Contract, #3)'));
  const r = await escribir(firmante, C(), 'crear_circulo', [
    dir(firmante.direccion()),
    dir(config.token.contrato),
    nativeToScVal(cuota, { type: 'i128' }),
    u32(p.integrantes),
    u32(p.posicion),
  ], alEnviar);
  if (!r.retval) throw new ErrorDeOrbita('Desconocido', 'No se pudo leer el número del círculo creado.');
  return { circuloId: Number(scValToNative(r.retval)), hash: r.hash };
}

export type ResultadoDeCreacion = { estado: 'exito'; circuloId: number } | { estado: 'fallida' } | { estado: 'pendiente' };

/** Qué pasó con una creación ya enviada: sirve para no crear dos veces si se agotó la espera. */
export async function resultadoDeCreacion(hash: string): Promise<ResultadoDeCreacion> {
  try {
    const r = await servidor.getTransaction(hash);
    if (r.status === rpc.Api.GetTransactionStatus.SUCCESS) {
      if (!r.returnValue) throw new ErrorDeOrbita('Desconocido', 'No se pudo leer el número del círculo creado.');
      return { estado: 'exito', circuloId: Number(scValToNative(r.returnValue)) };
    }
    if (r.status === rpc.Api.GetTransactionStatus.FAILED) return { estado: 'fallida' };
    return { estado: 'pendiente' };
  } catch (e) {
    throw traducirError(e, { metodo: 'crear_circulo' });
  }
}

export async function unirse(firmante: Firmante, id: number, posicion: number): Promise<ResultadoEscritura> {
  const { hash } = await escribir(firmante, C(), 'unirse', [circuloId(id), dir(firmante.direccion()), u32(posicion)]);
  return { hash };
}

export async function salir(firmante: Firmante, id: number): Promise<ResultadoEscritura> {
  const { hash } = await escribir(firmante, C(), 'salir', [circuloId(id), dir(firmante.direccion())]);
  return { hash };
}

export async function aportar(firmante: Firmante, id: number): Promise<ResultadoEscritura> {
  const { hash } = await escribir(firmante, C(), 'aportar', [circuloId(id), dir(firmante.direccion())]);
  return { hash };
}

/** Cualquiera puede llamarla cuando todos aportaron. */
export async function cobrarTurno(firmante: Firmante, id: number): Promise<ResultadoEscritura> {
  const { hash } = await escribir(firmante, C(), 'cobrar_turno', [circuloId(id)]);
  return { hash };
}

export async function cerrarIntegrante(firmante: Firmante, id: number, integrante: string): Promise<ResultadoEscritura> {
  const { hash } = await escribir(firmante, C(), 'cerrar_integrante', [circuloId(id), dir(integrante)]);
  return { hash };
}

// ---------- Lecturas ----------

export async function leerCirculo(id: number): Promise<Circulo> {
  const c = await leer<Record<string, unknown>>(C(), 'circulo', [circuloId(id)]);
  const posiciones: Record<number, string> = {};
  const mapa = c.posiciones as Map<number, string> | Record<string, string>;
  const pares = mapa instanceof Map ? [...mapa.entries()] : Object.entries(mapa);
  for (const [k, v] of pares) posiciones[Number(k)] = String(v);
  const estado = c.estado;
  return {
    organizador: String(c.organizador),
    token: String(c.token),
    cuota: BigInt(c.cuota as bigint),
    integrantes: Number(c.integrantes),
    posiciones,
    estado: (Array.isArray(estado) ? estado[0] : estado) as EstadoCirculo,
    inicio: Number(c.inicio),
    ronda: Number(c.ronda),
  };
}

/** Si la parte de esa persona ya se cerró (garantía devuelta). Solo tiene sentido con el círculo `Completado`. */
export async function estaCerrado(id: number, direccion: string): Promise<boolean> {
  const r = await leer<boolean | undefined>(C(), 'cerrado', [circuloId(id), dir(direccion)]);
  if (r === undefined) throw new ErrorDeOrbita('Desconocido', 'No se pudo leer si ya se recuperó la garantía.');
  return Boolean(r);
}

export async function leerIntegrante(id: number, direccion: string): Promise<Integrante> {
  const i = await leer<{ posicion: number; deuda: bigint; incumplio: boolean }>(C(), 'integrante', [
    circuloId(id),
    dir(direccion),
  ]);
  return { posicion: Number(i.posicion), deuda: BigInt(i.deuda), incumplio: Boolean(i.incumplio) };
}

export async function pendientes(id: number): Promise<string[]> {
  return (await leer<string[]>(C(), 'pendientes', [circuloId(id)])).map(String);
}

/** Fecha límite de la ronda actual, en segundos Unix. */
export async function vencimiento(id: number): Promise<number> {
  return Number(await leer<bigint>(C(), 'vencimiento', [circuloId(id)]));
}

/** Cómo quedó la parte de `direccion` en `ronda` (base cero); `null` si todavía no hay pago. */
export async function leerPago(id: number, ronda: number, direccion: string): Promise<TipoPago | null> {
  const p = await leer<unknown>(C(), 'pago', [circuloId(id), u32(ronda), dir(direccion)]);
  if (p === null || p === undefined) return null;
  const v = Array.isArray(p) ? p[0] : p;
  return v === 'ATiempo' || v === 'Tarde' || v === 'Cubierto' ? v : null;
}

/** Saldo de pesos de una cuenta, en unidades mínimas. */
export async function saldoDePesos(direccion: string): Promise<bigint> {
  return BigInt(await leer<bigint>(config.token.contrato, 'balance', [dir(direccion)]));
}
