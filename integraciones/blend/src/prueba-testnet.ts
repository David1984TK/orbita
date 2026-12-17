// Prueba técnica en TESTNET: depósito y retiro en Blend. Sin Pollar, sin mainnet.
import { execFileSync } from 'node:child_process';
import { appendFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Keypair } from '@stellar/stellar-sdk';
import { BLEND_TESTNET, depositar, posicion, retirar } from './blend.js';

const IDENTIDAD = 'orbita-blend';
const MONTO = '10'; // XLM de testnet
const LOG = fileURLToPath(new URL('../evidencia-testnet.log', import.meta.url));

// El secreto vive solo en memoria: no se imprime ni se escribe a disco.
const firmante = Keypair.fromSecret(
  execFileSync('stellar', ['keys', 'secret', IDENTIDAD], { encoding: 'utf8' }).trim(),
);
const direccion = firmante.publicKey();

writeFileSync(LOG, '');
const linea = (t: string) => {
  console.log(t);
  appendFileSync(LOG, t + '\n');
};

linea(`Blend testnet - ${new Date().toISOString()}`);
linea(`Cuenta: ${direccion}`);
linea(`Pool: ${BLEND_TESTNET.pool} (TestnetV2)`);
linea(`Activo: ${BLEND_TESTNET.xlm} (XLM nativo de testnet)`);
linea(`Posición inicial: ${JSON.stringify(await posicion(direccion))}`);

const dep = await depositar(firmante, BLEND_TESTNET.pool, BLEND_TESTNET.xlm, MONTO);
linea(`Depósito de ${MONTO} XLM: ${dep.hash}\n  ${dep.enlace}`);
linea(`Posición tras depósito: ${JSON.stringify(await posicion(direccion))}`);

const ret = await retirar(firmante, BLEND_TESTNET.pool, BLEND_TESTNET.xlm, 'todo');
linea(`Retiro total: ${ret.hash}\n  ${ret.enlace}`);
linea(`Posición tras retiro: ${JSON.stringify(await posicion(direccion))}`);
