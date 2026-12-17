// Configuración de la red Stellar (testnet). Las direcciones salen de
// contracts/despliegues/testnet.json, igual que en la web y el servidor.
import despliegue from '../../../../contracts/despliegues/testnet.json';

export interface Despliegue {
  red: string;
  token: { codigo: string; emisor: string; contrato: string; decimales: number };
  contratos: { circulo: string; garantia: string; reputacion: string; fondo: string };
  admin: string;
}

export const config = despliegue as Despliegue;

export const PASSPHRASE_TESTNET = 'Test SDF Network ; September 2015';
export const URL_RPC = 'https://soroban-testnet.stellar.org';
export const URL_HORIZON = 'https://horizon-testnet.stellar.org';
export const URL_FRIENDBOT = 'https://friendbot.stellar.org';

export const esTestnet = config.red === 'testnet';
export const passphrase = PASSPHRASE_TESTNET;
