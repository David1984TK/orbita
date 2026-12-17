// Configuración de la red Stellar. Las direcciones salen de
// contracts/despliegues/testnet.json (alias `@despliegue`), así la web y el
// servidor leen siempre lo mismo.
import despliegue from '@despliegue';

export interface Despliegue {
  red: string;
  token: { codigo: string; emisor: string; contrato: string; decimales: number };
  contratos: { circulo: string; garantia: string; reputacion: string; fondo: string };
  admin: string;
  cuotaMaximaPesos: number;
}

export const config = despliegue as Despliegue;

export const PASSPHRASE_TESTNET = 'Test SDF Network ; September 2015';
export const URL_RPC = 'https://soroban-testnet.stellar.org';
export const URL_HORIZON = 'https://horizon-testnet.stellar.org';
export const URL_FRIENDBOT = 'https://friendbot.stellar.org';

export const esTestnet = config.red === 'testnet';
export const passphrase = PASSPHRASE_TESTNET;

const ESCALA = 10n ** BigInt(config.token.decimales);

/** Convierte pesos ("600", "12.5", 600) a unidades mínimas (7 decimales) sin perder precisión. */
export function pesosAUnidades(pesos: string | number | bigint): bigint {
  const texto = typeof pesos === 'number' ? numeroATexto(pesos) : String(pesos).trim();
  const m = /^(\d+)(?:\.(\d+))?$/.exec(texto);
  if (!m) throw new Error(`Monto inválido: ${texto}`);
  const decimales = config.token.decimales;
  const fraccion = m[2] ?? '';
  if (fraccion.length > decimales) throw new Error(`Máximo ${decimales} decimales: ${texto}`);
  return BigInt(m[1]) * ESCALA + BigInt(fraccion.padEnd(decimales, '0') || '0');
}

/** Convierte unidades mínimas a texto en pesos, sin ceros sobrantes ("6000000000" -> "600"). */
export function unidadesAPesos(unidades: bigint): string {
  const negativo = unidades < 0n;
  const abs = negativo ? -unidades : unidades;
  const entero = abs / ESCALA;
  const fraccion = (abs % ESCALA).toString().padStart(config.token.decimales, '0').replace(/0+$/, '');
  return `${negativo ? '-' : ''}${entero}${fraccion ? '.' + fraccion : ''}`;
}

function numeroATexto(n: number): string {
  if (!Number.isFinite(n) || n < 0) throw new Error(`Monto inválido: ${n}`);
  // toFixed evita la notación científica; 7 decimales bastan para el token.
  return n.toFixed(config.token.decimales);
}
