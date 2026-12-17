// Firmante de desarrollo: una llave creada en el navegador y guardada en
// localStorage. SOLO testnet. Si la red del despliegue no es testnet, no crea ni
// carga nada. En producción se reemplaza por Pollar (ver firmante.ts).
import { Keypair, TransactionBuilder, Operation, Asset, Horizon, Networks, NotFoundError } from '@stellar/stellar-sdk';
import type { Firmante } from './firmante';
import { config, URL_FRIENDBOT, URL_HORIZON } from './red';

const LIMITE_MS = 30_000;
const CLAVE = 'orbita.llaveDeDesarrollo';

export class LlaveDeDesarrolloNoPermitida extends Error {
  constructor() {
    super('La llave de desarrollo solo funciona en la red de pruebas.');
    this.name = 'LlaveDeDesarrolloNoPermitida';
  }
}

export interface LlaveDeDesarrollo extends Firmante {
  prepararCuenta(): Promise<{ fondeada: boolean; lineaCreada: boolean }>;
}

function exigirTestnet(red: string = config.red): void {
  if (red !== 'testnet') throw new LlaveDeDesarrolloNoPermitida();
}

/** Crea (o recupera de localStorage) la llave de desarrollo. `memoria: true` no toca el almacenamiento (pruebas). */
export function llaveDeDesarrollo(opciones: { memoria?: boolean; red?: string } = {}): LlaveDeDesarrollo {
  // `__ES_TESTNET__` lo fija vite.config.ts al compilar según el despliegue: con otra
  // red el minificador elimina todo lo que sigue y la llave no existe en el bundle.
  if (!__ES_TESTNET__) throw new LlaveDeDesarrolloNoPermitida();
  exigirTestnet(opciones.red);
  const par = opciones.memoria ? Keypair.random() : cargarOCrear();
  return crearFirmante(par);
}

function cargarOCrear(): Keypair {
  const guardada = localStorage.getItem(CLAVE);
  if (guardada) return Keypair.fromSecret(guardada);
  const nueva = Keypair.random();
  localStorage.setItem(CLAVE, nueva.secret());
  return nueva;
}

export function olvidarLlaveDeDesarrollo(): void {
  localStorage.removeItem(CLAVE);
}

function crearFirmante(par: Keypair): LlaveDeDesarrollo {
  const horizon = new Horizon.Server(URL_HORIZON);
  return {
    direccion: () => par.publicKey(),
    async firmarMensaje(texto) {
      // Sin `Buffer`: en el navegador no existe (solo en Node, donde corrían las pruebas).
      const firma = par.sign(new TextEncoder().encode(texto) as Parameters<typeof par.sign>[0]);
      return btoa(String.fromCharCode(...new Uint8Array(firma)));
    },
    async firmarTransaccion(xdrBase64, pass) {
      const tx = TransactionBuilder.fromXDR(xdrBase64, pass);
      tx.sign(par);
      return tx.toXDR();
    },
    async prepararCuenta() {
      exigirTestnet();
      let fondeada = false;
      const conLimite = <T>(p: Promise<T>, que: string) =>
        Promise.race([
          p,
          new Promise<never>((_, no) =>
            setTimeout(() => no(new Error(`Se agotó el tiempo al ${que}. Revisa tu conexión e intenta de nuevo.`)), LIMITE_MS),
          ),
        ]);
      const cargar = () => conLimite(horizon.loadAccount(par.publicKey()), 'consultar tu cuenta de pruebas');
      const esNoEncontrada = (e: unknown) =>
        e instanceof NotFoundError || (e as { response?: { status?: number } })?.response?.status === 404;
      let cuenta;
      try {
        cuenta = await cargar();
      } catch (e) {
        if (!esNoEncontrada(e)) throw e;
        let falloFriendbot: unknown = null;
        try {
          const r = await conLimite(fetch(`${URL_FRIENDBOT}?addr=${par.publicKey()}`), 'crear tu cuenta de pruebas');
          if (!r.ok) falloFriendbot = new Error('No se pudo crear la cuenta de pruebas.');
          else fondeada = true;
        } catch (e2) {
          falloFriendbot = e2;
        }
        try {
          cuenta = await cargar();
        } catch {
          throw falloFriendbot ?? new Error('No se pudo crear la cuenta de pruebas.');
        }
      }
      const activo = new Asset(config.token.codigo, config.token.emisor);
      const tieneLinea = (c: { balances: unknown[] }) =>
        (c.balances as { asset_code?: string; asset_issuer?: string }[]).some(
          (b) => b.asset_code === activo.code && b.asset_issuer === activo.issuer,
        );
      if (tieneLinea(cuenta)) return { fondeada, lineaCreada: false };
      const tx = new TransactionBuilder(cuenta, { fee: '100000', networkPassphrase: Networks.TESTNET })
        .addOperation(Operation.changeTrust({ asset: activo }))
        .setTimeout(60)
        .build();
      tx.sign(par);
      try {
        await conLimite(horizon.submitTransaction(tx), 'crear la línea de pesos');
      } catch (e) {
        const codigos = JSON.stringify((e as { response?: { data?: unknown } })?.response?.data ?? '');
        if (!/tx_bad_seq/.test(codigos)) throw e;
        if (tieneLinea(await cargar())) return { fondeada, lineaCreada: false };
        throw e;
      }
      return { fondeada, lineaCreada: true };
    },
  };
}
