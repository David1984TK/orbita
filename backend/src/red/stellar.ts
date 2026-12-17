// Las piezas reales: lectura del contrato por RPC y grifo de PESOS de testnet.
// Se usan solo desde servidor.ts; las pruebas usan simulaciones.

import {
  Account,
  Address,
  BASE_FEE,
  Contract,
  Horizon,
  Keypair,
  Networks,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
} from '@stellar/stellar-sdk';
import { EnvioIncierto, SinLineaDeConfianza, UNIDADES_POR_PESO } from './tipos';
import type { Cadena, CirculoEnRed, Grifo } from './tipos';

export type OpcionesDeRed = {
  urlRpc: string;
  urlHorizon: string;
  passphrase?: string;
};

const PASSPHRASE_TESTNET = Networks.TESTNET;
/** Lee `circulo(circulo_id)` del contrato simulando la llamada. No firma ni cuesta nada. */
export function cadenaPorRpc(opciones: OpcionesDeRed & { contratoCirculo: string }): Cadena {
  const servidor = new rpc.Server(opciones.urlRpc);
  const contrato = new Contract(opciones.contratoCirculo);
  const passphrase = opciones.passphrase ?? PASSPHRASE_TESTNET;
  return {
    async leerCirculo(id): Promise<CirculoEnRed | null> {
      const tx = new TransactionBuilder(// La simulación no consulta ni cobra la cuenta de origen: basta una ficticia.
      new Account(Keypair.random().publicKey(), '0'), {
        fee: BASE_FEE,
        networkPassphrase: passphrase,
      })
        .addOperation(contrato.call('circulo', nativeToScVal(id, { type: 'u32' })))
        .setTimeout(30)
        .build();
      const sim = await servidor.simulateTransaction(tx);
      // Un id que no existe hace fallar la simulación: es "no existe", no un fallo de red.
      if (rpc.Api.isSimulationError(sim)) return null;
      const valor = sim.result?.retval;
      if (!valor) return null;
      const c = scValToNative(valor) as { organizador: unknown; token: unknown; cuota: bigint | number; integrantes: number };
      return {
        organizador: String(c.organizador),
        token: String(c.token),
        cuota: BigInt(c.cuota),
        integrantes: Number(c.integrantes),
      };
    },
  };
}

/**
 * Grifo: el emisor de PESOS manda PESOS de prueba con `transfer` del contrato del
 * token (sirve igual para cuentas G y contratos C). El secreto solo vive en memoria
 * y jamás se escribe en un log.
 */
export function grifoDeTestnet(
  opciones: OpcionesDeRed & { secretoDelEmisor: string; contratoPesos: string; codigo: string },
): Grifo {
  const llave = Keypair.fromSecret(opciones.secretoDelEmisor);
  const servidor = new rpc.Server(opciones.urlRpc);
  const horizon = new Horizon.Server(opciones.urlHorizon);
  const passphrase = opciones.passphrase ?? PASSPHRASE_TESTNET;
  const contrato = new Contract(opciones.contratoPesos);

  async function tieneLinea(direccion: string): Promise<boolean> {
    // Un contrato (C...) no necesita línea de confianza clásica.
    if (direccion.startsWith('C')) return true;
    try {
      const cuenta = await horizon.loadAccount(direccion);
      return cuenta.balances.some(
        (b) =>
          'asset_code' in b && b.asset_code === opciones.codigo && 'asset_issuer' in b && b.asset_issuer === llave.publicKey(),
      );
    } catch (e) {
      // 404: la cuenta no existe en la red todavía, así que no tiene línea.
      if ((e as { response?: { status?: number } }).response?.status === 404) return false;
      throw e;
    }
  }

  return {
    async enviarPesos(direccion, pesos) {
      if (!(await tieneLinea(direccion))) throw new SinLineaDeConfianza();
      const emisor = await servidor.getAccount(llave.publicKey());
      const monto = BigInt(pesos) * UNIDADES_POR_PESO;
      const tx = new TransactionBuilder(emisor, { fee: BASE_FEE, networkPassphrase: passphrase })
        .addOperation(
          contrato.call(
            'transfer',
            new Address(llave.publicKey()).toScVal(),
            new Address(direccion).toScVal(),
            nativeToScVal(monto, { type: 'i128' }),
          ),
        )
        .setTimeout(60)
        .build();
      const preparada = await servidor.prepareTransaction(tx);
      preparada.sign(llave);
      const hash = Buffer.from(preparada.hash()).toString('hex');
      // Desde aquí la transacción pudo salir: cualquier duda es EnvioIncierto y
      // el servicio conserva el turno de 24 h (mejor no dar de más).
      let envio;
      try {
        envio = await servidor.sendTransaction(preparada);
      } catch {
        throw new EnvioIncierto(hash);
      }
      if (envio.status === 'ERROR') throw new Error('La red rechazó el envío de PESOS de prueba.');
      for (let i = 0; i < 20; i += 1) {
        try {
          const r = await servidor.getTransaction(envio.hash);
          if (r.status === rpc.Api.GetTransactionStatus.SUCCESS) return { hash: envio.hash };
          if (r.status === rpc.Api.GetTransactionStatus.FAILED) throw new Error('El envío de PESOS de prueba falló en la red.');
        } catch (e) {
          if (e instanceof Error && e.message.startsWith('El envío')) throw e;
          // Error de consulta: se sigue intentando.
        }
        await new Promise((ok) => setTimeout(ok, 1500));
      }
      throw new EnvioIncierto(envio.hash);
    },
  };
}
