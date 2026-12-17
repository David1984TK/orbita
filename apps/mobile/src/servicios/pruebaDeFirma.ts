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

export class ErrorDePrueba extends Error {
  constructor(
    mensaje: string,
    public readonly detalle?: string,
  ) {
    super(mensaje);
    this.name = 'ErrorDePrueba';
  }
}

const REINTENTOS = 2;
const TIEMPO_LIMITE_MS = 60_000;
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Fallo de la red o del ledger (no del contrato): vale la pena volver a simular y enviar. */
class Reintentable extends Error {}

export function traducirErrorDePrueba(causa: unknown): ErrorDePrueba {
  if (causa instanceof ErrorDePrueba) return causa;
  const texto = causa instanceof Error ? causa.message : String(causa);
  if (/Contract, #10|insufficient|underfunded|balance/i.test(texto)) {
    return new ErrorDePrueba('Tu cuenta de prueba no está lista. Prepárala de nuevo e inténtalo otra vez.', texto);
  }
  if (/Network request failed|Failed to fetch|NetworkError|network|ECONN|ENOTFOUND/i.test(texto)) {
    return new ErrorDePrueba('No hay conexión. Revisa tu internet e inténtalo otra vez.', texto);
  }
  if (/tiempo|timeout/i.test(texto)) {
    return new ErrorDePrueba('La firma tardó demasiado. Inténtalo de nuevo en un momento.', texto);
  }
  return new ErrorDePrueba('Algo salió mal al firmar. Inténtalo de nuevo en un momento.', texto);
}

export interface OpcionesPrueba {
  /** Ya es un reintento (se llamó antes de volver a intentar): sirve para avisar en pantalla. */
  alReintentar?: (intento: number) => void;
}

export async function pruebaDeFirma(firmante: Firmante, opciones: OpcionesPrueba = {}): Promise<ResultadoDePrueba> {
  const inicio = Date.now();
  const servidor = new rpc.Server(URL_RPC);
  let ultimo: Error = new Error('Sin intentos');
  try {
    for (let intento = 0; intento <= REINTENTOS; intento++) {
      if (intento > 0) {
        opciones.alReintentar?.(intento);
        await esperar(2000 + Math.random() * 2000);
      }
      try {
        const r = await enviarUnaVez(servidor, firmante);
        return { ...r, duracionMs: Date.now() - inicio };
      } catch (e) {
        if (!(e instanceof Reintentable) || intento === REINTENTOS) {
          throw e instanceof Reintentable ? new Error(e.message) : e;
        }
        ultimo = e;
      }
    }
    throw ultimo;
  } catch (e) {
    throw traducirErrorDePrueba(e);
  }
}

async function enviarUnaVez(servidor: rpc.Server, firmante: Firmante): Promise<{ hash: string; ledger: number }> {
  const yo = new Address(firmante.direccion()).toScVal();
  const cuenta = await servidor.getAccount(firmante.direccion()); // secuencia fresca en cada intento
  const tx = new TransactionBuilder(cuenta, { fee: '1000000', networkPassphrase: passphrase })
    .addOperation(new Contract(config.token.contrato).call('transfer', yo, yo, nativeToScVal(0n, { type: 'i128' })))
    .setTimeout(120)
    .build();
  const sim = await servidor.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) throw new Error(sim.error); // lógica del contrato: no se reintenta
  const preparada = rpc.assembleTransaction(tx, sim).build();
  const firmada = await firmante.firmarTransaccion(preparada.toXDR(), passphrase);
  const envio = await servidor.sendTransaction(TransactionBuilder.fromXDR(firmada, passphrase));
  if (envio.status === 'ERROR' || envio.status === 'TRY_AGAIN_LATER') {
    throw new Reintentable(`Envío rechazado: status=${envio.status}`);
  }
  const limite = Date.now() + TIEMPO_LIMITE_MS;
  while (Date.now() < limite) {
    const r = await servidor.getTransaction(envio.hash);
    if (r.status === rpc.Api.GetTransactionStatus.SUCCESS) return { hash: envio.hash, ledger: r.ledger };
    if (r.status === rpc.Api.GetTransactionStatus.FAILED) {
      throw new Reintentable(`Transacción fallida ${envio.hash} status=FAILED`);
    }
    await esperar(1500);
  }
  throw new Error('Se agotó el tiempo de espera de la confirmación (timeout).');
}
