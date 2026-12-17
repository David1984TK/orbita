// Una llamada a contrato firmada, repetible y sin efectos: `transfer(yo, yo, 0)`
// en el contrato del token PESOS. Con la línea de confianza creada, el contrato
// acepta mover 0 (verificado con una simulación real contra testnet) y no cambia
// ningún saldo, así que se puede repetir sin límite. (`transfer(yo, yo, 1)` no
// sirve: sin saldo falla con el error #10 del token.) Sigue el patrón de
// `escribir` de la web: simular, preparar, firmar, enviar, esperar, y reintentar
// si la red o el ledger fallan.
import { Address, Contract, TransactionBuilder, nativeToScVal, rpc } from '@stellar/stellar-sdk';
import type { Firmante } from './firmante';
import { config, passphrase, URL_RPC } from './red';

export interface ResultadoDePrueba {
  hash: string;
  ledger: number;
  duracionMs: number;
}

export type TipoDeError = 'cuenta' | 'red' | 'tiempo' | 'otro';

export class ErrorDePrueba extends Error {
  constructor(
    mensaje: string,
    public readonly tipo: TipoDeError = 'otro',
    public readonly detalle?: string,
  ) {
    super(mensaje);
    this.name = 'ErrorDePrueba';
  }
}

const REINTENTOS = 2;
const TIEMPO_LIMITE_MS = 60_000;
const LIMITE_LLAMADA_MS = 20_000;
const esperarReal = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Fallo de la red o del ledger (no del contrato): vale la pena volver a simular y enviar. */
class Reintentable extends Error {
  constructor(
    mensaje: string,
    public readonly causa: unknown = new Error(mensaje),
  ) {
    super(mensaje);
  }
}

/** Corre una llamada de red con límite de tiempo y limpia su temporizador. */
async function conLimite<T>(llamada: () => Promise<T>, que: string): Promise<T> {
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      llamada(),
      new Promise<never>((_, no) => {
        temporizador = setTimeout(() => no(new Error(`Se agotó el tiempo (timeout) al ${que}.`)), LIMITE_LLAMADA_MS);
      }),
    ]);
  } finally {
    clearTimeout(temporizador);
  }
}

/** Una llamada de red cuyo fallo (o tiempo agotado) no es del contrato: se puede reintentar. */
async function llamadaDeRed<T>(llamada: () => Promise<T>, que: string): Promise<T> {
  try {
    return await conLimite(llamada, que);
  } catch (e) {
    throw new Reintentable(e instanceof Error ? e.message : String(e), e);
  }
}

export function traducirErrorDePrueba(causa: unknown): ErrorDePrueba {
  if (causa instanceof ErrorDePrueba) return causa;
  const texto = causa instanceof Error ? causa.message : String(causa);
  if (/Contract, #10|insufficient|underfunded|trustline|op_no_trust/i.test(texto)) {
    return new ErrorDePrueba(
      'Tu cuenta de prueba no está lista. Toca "Preparar de nuevo" e inténtalo otra vez.',
      'cuenta',
      texto,
    );
  }
  if (/Network request failed|Failed to fetch|NetworkError|network|ECONN|ENOTFOUND/i.test(texto)) {
    return new ErrorDePrueba('No hay conexión. Revisa tu internet e inténtalo otra vez.', 'red', texto);
  }
  if (/tiempo|timeout/i.test(texto)) {
    return new ErrorDePrueba('La firma tardó demasiado. Inténtalo de nuevo en un momento.', 'tiempo', texto);
  }
  return new ErrorDePrueba('Algo salió mal al firmar. Inténtalo de nuevo en un momento.', 'otro', texto);
}

export interface OpcionesPrueba {
  /** Ya es un reintento (se llamó antes de volver a intentar): sirve para avisar en pantalla. */
  alReintentar?: (intento: number) => void;
  /** Espera entre reintentos y sondeos; se inyecta en las pruebas para que corran rápido. */
  esperar?: (ms: number) => Promise<void>;
}

export async function pruebaDeFirma(firmante: Firmante, opciones: OpcionesPrueba = {}): Promise<ResultadoDePrueba> {
  const inicio = Date.now();
  const esperar = opciones.esperar ?? esperarReal;
  const servidor = new rpc.Server(URL_RPC);
  let ultimo: Error = new Error('Sin intentos');
  try {
    for (let intento = 0; intento <= REINTENTOS; intento++) {
      if (intento > 0) {
        opciones.alReintentar?.(intento);
        await esperar(2000 + Math.random() * 2000);
      }
      try {
        const r = await enviarUnaVez(servidor, firmante, esperar);
        return { ...r, duracionMs: Date.now() - inicio };
      } catch (e) {
        if (!(e instanceof Reintentable) || intento === REINTENTOS) {
          throw e instanceof Reintentable ? e.causa : e;
        }
        ultimo = e;
      }
    }
    throw ultimo;
  } catch (e) {
    throw traducirErrorDePrueba(e);
  }
}

async function enviarUnaVez(
  servidor: rpc.Server,
  firmante: Firmante,
  esperar: (ms: number) => Promise<void>,
): Promise<{ hash: string; ledger: number }> {
  const yo = new Address(firmante.direccion()).toScVal();
  const cuenta = await llamadaDeRed(() => servidor.getAccount(firmante.direccion()), 'consultar tu cuenta'); // secuencia fresca en cada intento
  const tx = new TransactionBuilder(cuenta, { fee: '1000000', networkPassphrase: passphrase })
    .addOperation(new Contract(config.token.contrato).call('transfer', yo, yo, nativeToScVal(0n, { type: 'i128' })))
    .setTimeout(120)
    .build();
  const sim = await llamadaDeRed(() => servidor.simulateTransaction(tx), 'simular la firma');
  if (rpc.Api.isSimulationError(sim)) throw new Error(sim.error); // lógica del contrato: no se reintenta
  const preparada = rpc.assembleTransaction(tx, sim).build();
  const firmada = await firmante.firmarTransaccion(preparada.toXDR(), passphrase);
  const envio = await llamadaDeRed(
    () => servidor.sendTransaction(TransactionBuilder.fromXDR(firmada, passphrase)),
    'enviar la firma',
  );
  if (envio.status === 'ERROR' || envio.status === 'TRY_AGAIN_LATER') {
    throw new Reintentable(`Envío rechazado: status=${envio.status}`);
  }
  const limite = Date.now() + TIEMPO_LIMITE_MS;
  while (Date.now() < limite) {
    let r: Awaited<ReturnType<typeof servidor.getTransaction>>;
    try {
      r = await conLimite(() => servidor.getTransaction(envio.hash), 'confirmar la firma');
    } catch {
      // Un fallo puntual de red al sondear no aborta: se sigue intentando hasta el límite.
      await esperar(1500);
      continue;
    }
    if (r.status === rpc.Api.GetTransactionStatus.SUCCESS) return { hash: envio.hash, ledger: r.ledger };
    if (r.status === rpc.Api.GetTransactionStatus.FAILED) {
      throw new Reintentable(`Transacción fallida ${envio.hash} status=FAILED`);
    }
    await esperar(1500);
  }
  throw new Error('Se agotó el tiempo de espera de la confirmación (timeout).');
}
