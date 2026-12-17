// Lo que el servidor necesita de la red de Stellar, detrás de interfaces
// intercambiables (como el `enviador`): en producción hablan con la red y en
// las pruebas se simulan. El servidor solo LEE la cadena; lo único que firma es
// el grifo de pruebas, con la llave del emisor de PESOS de testnet.

import { StrKey } from '@stellar/stellar-sdk';

/** Acepta una cuenta (G...) o un contrato (C...), que es lo que puede dar una smart wallet. */
export function esDireccionValida(texto: string): boolean {
  return StrKey.isValidEd25519PublicKey(texto) || StrKey.isValidContract(texto);
}

/** El círculo tal como lo guarda el contrato `circulo`. */
export type CirculoEnRed = {
  organizador: string;
  token: string;
  /** Unidades mínimas del token (7 decimales): 600 pesos son 6_000_000_000n. */
  cuota: bigint;
  integrantes: number;
};

export type Cadena = {
  /** `null` si ese id no existe en el contrato. Lanza si la red no responde. */
  leerCirculo(id: number): Promise<CirculoEnRed | null>;
};

export class SinLineaDeConfianza extends Error {
  constructor() {
    super('La cuenta no tiene línea de confianza a PESOS.');
  }
}

/**
 * La transacción ya se mandó (o pudo mandarse) pero no se supo si se confirmó.
 * Quien la reciba NO debe liberar el turno del día: podría haber PESOS en camino.
 */
export class EnvioIncierto extends Error {
  constructor(readonly hash: string) {
    super('El envío no se pudo confirmar.');
  }
}

export type Grifo = {
  /** Manda `pesos` PESOS enteros de prueba. Devuelve el hash de la transacción. */
  enviarPesos(direccion: string, pesos: number): Promise<{ hash: string }>;
};

/** Decimales del token PESOS: la cuota del contrato viene multiplicada por 10^7. */
export const DECIMALES_DE_PESOS = 7;
export const UNIDADES_POR_PESO = 10n ** BigInt(DECIMALES_DE_PESOS);
