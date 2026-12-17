// Depósito y retiro en un pool de Blend (solo prueba técnica, sin rendimiento a usuarios).
// "Depositar sin pedir prestado" = petición Supply (0) y Withdraw (1) del pool.
import { PoolContractV2, PoolV2, RequestType, type Request } from '@blend-capital/blend-sdk';
import {
  BASE_FEE,
  Keypair,
  Transaction,
  TransactionBuilder,
  rpc,
  xdr,
} from '@stellar/stellar-sdk';

export const RED_TESTNET = {
  rpc: 'https://soroban-testnet.stellar.org',
  passphrase: 'Test SDF Network ; September 2015',
} as const;

/** Direcciones oficiales de Blend en testnet (blend-capital/blend-utils, testnet.contracts.json). */
export const BLEND_TESTNET = {
  pool: 'CCEBVDYM32YNYCVNRXQKDFFPISJJCV557CDZEIRBEE4NCV4KHPQ44HGF', // TestnetV2
  xlm: 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC', // SAC del XLM nativo
  usdc: 'CAQCFVLOBK5GIULPNZRGATJJMIZL5BSP7X5YJVMGCPTUEPFM4AVSRCJU',
} as const;

export const DECIMALES = 7;
/** Para "retirar todo" se pide un stroop de más que la posición; Blend recorta a lo que hay. */
export const MARGEN_RETIRO_TOTAL = 1n;

/** "1.5" -> 15000000n. Rechaza más de 7 decimales, negativos y cero. */
export function aUnidades(monto: string, decimales = DECIMALES): bigint {
  if (!/^\d+(\.\d+)?$/.test(monto)) throw new Error(`Monto inválido: ${monto}`);
  const [entera, frac = ''] = monto.split('.');
  if (frac.length > decimales) throw new Error(`Máximo ${decimales} decimales: ${monto}`);
  const v = BigInt(entera + frac.padEnd(decimales, '0'));
  if (v <= 0n) throw new Error('El monto debe ser mayor que cero');
  return v;
}

/** 15000000n -> "1.5" */
export function deUnidades(valor: bigint, decimales = DECIMALES): string {
  const neg = valor < 0n;
  const s = (neg ? -valor : valor).toString().padStart(decimales + 1, '0');
  const ent = s.slice(0, -decimales);
  const frac = s.slice(-decimales).replace(/0+$/, '');
  return `${neg ? '-' : ''}${ent}${frac ? '.' + frac : ''}`;
}

export type Movimiento = 'depositar' | 'retirar';

/** Arma la petición del pool. */
export function armarPeticion(tipo: Movimiento, activo: string, monto: string): Request {
  return {
    request_type: tipo === 'depositar' ? RequestType.Supply : RequestType.Withdraw,
    address: activo,
    amount: aUnidades(monto),
  };
}

export interface Resultado {
  hash: string;
  enlace: string;
}

export const enlaceTx = (hash: string) => `https://stellar.expert/explorer/testnet/tx/${hash}`;

async function enviar(firmante: Keypair, pool: string, peticion: Request): Promise<Resultado> {
  const servidor = new rpc.Server(RED_TESTNET.rpc);
  const cuenta = await servidor.getAccount(firmante.publicKey());
  const direccion = firmante.publicKey();
  // El SDK de Blend trae su propia copia de stellar-sdk: se pasa como XDR en base64.
  const op = xdr.Operation.fromXDR(
    new PoolContractV2(pool).submit({
      from: direccion,
      spender: direccion,
      to: direccion,
      requests: [peticion],
    }),
    'base64',
  );
  const tx = new TransactionBuilder(cuenta, { fee: BASE_FEE, networkPassphrase: RED_TESTNET.passphrase })
    .addOperation(op)
    .setTimeout(60)
    .build();
  const sim = await servidor.simulateTransaction(tx);
  if (!rpc.Api.isSimulationSuccess(sim)) throw new Error(`La simulación falló: ${JSON.stringify(sim)}`);
  // Margen del 30 % en recursos: el interés se devenga entre la simulación y la ejecución.
  const datos = sim.transactionData;
  const r = datos.build().resources;
  datos.setResources(
    Math.ceil(r.instructions * 1.3),
    Math.ceil(r.diskReadBytes * 1.3),
    Math.ceil(r.writeBytes * 1.3),
  );
  const lista = rpc
    .assembleTransaction(tx, { ...sim, minResourceFee: String(Math.ceil(Number(sim.minResourceFee) * 1.5)) })
    .build();
  lista.sign(firmante);
  const envio = await servidor.sendTransaction(lista as Transaction);
  if (envio.status === 'ERROR') throw new Error(`Envío rechazado: ${JSON.stringify(envio.errorResult)}`);
  const final = await servidor.pollTransaction(envio.hash, { attempts: 30 });
  if (final.status !== rpc.Api.GetTransactionStatus.SUCCESS) {
    throw new Error(`La transacción ${envio.hash} terminó en ${final.status}`);
  }
  return { hash: envio.hash, enlace: enlaceTx(envio.hash) };
}

export function depositar(firmante: Keypair, pool: string, activo: string, monto: string) {
  return enviar(firmante, pool, armarPeticion('depositar', activo, monto));
}

export async function retirar(firmante: Keypair, pool: string, activo: string, monto: string | 'todo') {
  if (monto === 'todo') {
    const actual = await posicion(firmante.publicKey(), activo, pool);
    const unidades = aUnidades(actual.depositado) + MARGEN_RETIRO_TOTAL;
    return enviar(firmante, pool, armarPeticion('retirar', activo, deUnidades(unidades)));
  }
  return enviar(firmante, pool, armarPeticion('retirar', activo, monto));
}

export interface Posicion {
  depositado: string; // en unidades del activo, con el interés devengado al corte
  colateral: string;
  prestado: string;
}

export async function posicion(
  direccion: string,
  activo: string = BLEND_TESTNET.xlm,
  pool: string = BLEND_TESTNET.pool,
): Promise<Posicion> {
  const p = await PoolV2.load(RED_TESTNET, pool);
  const reserva = p.reserves.get(activo);
  if (!reserva) throw new Error(`El pool ${pool} no tiene reserva para ${activo}`);
  const u = await p.loadUser(direccion);
  return {
    depositado: deUnidades(u.getSupply(reserva)),
    colateral: deUnidades(u.getCollateral(reserva)),
    prestado: deUnidades(u.getLiabilities(reserva)),
  };
}
