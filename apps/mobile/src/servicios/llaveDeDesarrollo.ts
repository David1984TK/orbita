// Firmante de desarrollo: una llave creada en el teléfono y guardada en el
// almacén seguro (Keychain / Keystore). SOLO testnet y SOLO en desarrollo
// (`__DEV__`): en una versión instalable no existe.
import { Asset, Horizon, Keypair, NotFoundError, Operation, TransactionBuilder } from '@stellar/stellar-sdk';
import * as SecureStore from 'expo-secure-store';
import type { Firmante } from './firmante';
import { config, PASSPHRASE_TESTNET, URL_FRIENDBOT, URL_HORIZON } from './red';

const LIMITE_MS = 30_000;
export const CLAVE_LLAVE = 'orbita.llaveDeDesarrollo';

export class LlaveDeDesarrolloNoPermitida extends Error {
  constructor() {
    super('La llave de desarrollo solo funciona en la red de pruebas y en versiones de desarrollo.');
    this.name = 'LlaveDeDesarrolloNoPermitida';
  }
}

export interface LlaveDeDesarrollo extends Firmante {
  prepararCuenta(alAvanzar?: (paso: PasoDePreparacion) => void): Promise<{ fondeada: boolean; lineaCreada: boolean }>;
}

export type PasoDePreparacion = 'consultando' | 'creando-cuenta' | 'creando-linea' | 'lista';

export interface OpcionesLlave {
  /** No toca el almacén seguro: llave nueva solo en memoria (pruebas). */
  memoria?: boolean;
  red?: string;
  esDesarrollo?: boolean;
}

/** Crea (o recupera del almacén seguro) la llave de desarrollo. Lanza fuera de testnet o de `__DEV__`. */
export async function llaveDeDesarrollo(opciones: OpcionesLlave = {}): Promise<LlaveDeDesarrollo> {
  const { red = config.red, esDesarrollo = __DEV__ } = opciones;
  if (red !== 'testnet' || !esDesarrollo) throw new LlaveDeDesarrolloNoPermitida();
  const par = opciones.memoria ? Keypair.random() : await cargarOCrear();
  return crearFirmante(par, red);
}

async function cargarOCrear(): Promise<Keypair> {
  const guardada = await SecureStore.getItemAsync(CLAVE_LLAVE);
  if (guardada) return Keypair.fromSecret(guardada);
  const nueva = Keypair.random();
  await SecureStore.setItemAsync(CLAVE_LLAVE, nueva.secret());
  return nueva;
}

export async function olvidarLlaveDeDesarrollo(): Promise<void> {
  await SecureStore.deleteItemAsync(CLAVE_LLAVE);
}

function codificarBase64(bytes: Uint8Array): string {
  let binario = '';
  for (let i = 0; i < bytes.length; i++) binario += String.fromCharCode(bytes[i]);
  return btoa(binario);
}

function crearFirmante(par: Keypair, red: string): LlaveDeDesarrollo {
  const horizon = new Horizon.Server(URL_HORIZON);
  const exigirTestnet = () => {
    if (red !== 'testnet') throw new LlaveDeDesarrolloNoPermitida();
  };
  return {
    direccion: () => par.publicKey(),
    async firmarMensaje(texto) {
      exigirTestnet();
      // TextEncoder y no `Buffer.from(texto)`: en la web ese camino rompió.
      const firma = par.sign(new TextEncoder().encode(texto) as unknown as Parameters<typeof par.sign>[0]);
      return codificarBase64(new Uint8Array(firma));
    },
    async firmarTransaccion(xdrBase64, pass) {
      exigirTestnet();
      if (pass !== PASSPHRASE_TESTNET) throw new LlaveDeDesarrolloNoPermitida();
      const tx = TransactionBuilder.fromXDR(xdrBase64, pass);
      tx.sign(par);
      return tx.toXDR();
    },
    async prepararCuenta(alAvanzar) {
      exigirTestnet();
      let fondeada = false;
      const conLimite = async <T>(p: Promise<T>, que: string): Promise<T> => {
        let temporizador: ReturnType<typeof setTimeout> | undefined;
        try {
          return await Promise.race([
            p,
            new Promise<never>((_, no) => {
              temporizador = setTimeout(
                () => no(new Error(`Se agotó el tiempo al ${que}. Revisa tu conexión e intenta de nuevo.`)),
                LIMITE_MS,
              );
            }),
          ]);
        } finally {
          clearTimeout(temporizador);
        }
      };
      const cargar = () => conLimite(horizon.loadAccount(par.publicKey()), 'consultar tu cuenta de pruebas');
      const esNoEncontrada = (e: unknown) =>
        e instanceof NotFoundError || (e as { response?: { status?: number } })?.response?.status === 404;
      alAvanzar?.('consultando');
      let cuenta;
      try {
        cuenta = await cargar();
      } catch (e) {
        if (!esNoEncontrada(e)) throw e;
        alAvanzar?.('creando-cuenta');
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
      if (tieneLinea(cuenta)) {
        alAvanzar?.('lista');
        return { fondeada, lineaCreada: false };
      }
      alAvanzar?.('creando-linea');
      const tx = new TransactionBuilder(cuenta, { fee: '100000', networkPassphrase: PASSPHRASE_TESTNET })
        .addOperation(Operation.changeTrust({ asset: activo }))
        .setTimeout(60)
        .build();
      tx.sign(par);
      try {
        await conLimite(horizon.submitTransaction(tx), 'crear la línea de pesos');
      } catch (e) {
        const codigos = JSON.stringify((e as { response?: { data?: unknown } })?.response?.data ?? '');
        if (!/tx_bad_seq/.test(codigos)) throw e;
        if (tieneLinea(await cargar())) {
          alAvanzar?.('lista');
          return { fondeada, lineaCreada: false };
        }
        throw e;
      }
      alAvanzar?.('lista');
      return { fondeada, lineaCreada: true };
    },
  };
}
