// Firmante de desarrollo: una llave creada en el navegador y guardada en
// localStorage. SOLO testnet. Si la red del despliegue no es testnet, no crea ni
// carga nada. En producción se reemplaza por Pollar (ver firmante.ts).
import { Keypair, TransactionBuilder, Operation, Asset, Horizon, Networks } from '@stellar/stellar-sdk';
import type { Firmante } from './firmante';
import { config, URL_FRIENDBOT, URL_HORIZON } from './red';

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
      return Buffer.from(par.sign(Buffer.from(texto, 'utf8'))).toString('base64');
    },
    async firmarTransaccion(xdrBase64, pass) {
      const tx = TransactionBuilder.fromXDR(xdrBase64, pass);
      tx.sign(par);
      return tx.toXDR();
    },
    async prepararCuenta() {
      exigirTestnet();
      let fondeada = false;
      let cuenta;
      try {
        cuenta = await horizon.loadAccount(par.publicKey());
      } catch {
        const r = await fetch(`${URL_FRIENDBOT}?addr=${par.publicKey()}`);
        if (!r.ok) throw new Error('No se pudo crear la cuenta de pruebas.');
        fondeada = true;
        cuenta = await horizon.loadAccount(par.publicKey());
      }
      const activo = new Asset(config.token.codigo, config.token.emisor);
      const tiene = cuenta.balances.some(
        (b) => 'asset_code' in b && b.asset_code === activo.code && b.asset_issuer === activo.issuer,
      );
      if (tiene) return { fondeada, lineaCreada: false };
      const tx = new TransactionBuilder(cuenta, { fee: '100000', networkPassphrase: Networks.TESTNET })
        .addOperation(Operation.changeTrust({ asset: activo }))
        .setTimeout(60)
        .build();
      tx.sign(par);
      await horizon.submitTransaction(tx);
      return { fondeada, lineaCreada: true };
    },
  };
}
