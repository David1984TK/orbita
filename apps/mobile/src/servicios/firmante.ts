// Quien firma por la persona. Misma interfaz que la web (apps/app-web/src/stellar/firmante.ts):
// las pantallas y los servicios solo conocen esto. En desarrollo la implementa
// `llaveDeDesarrollo.ts` (solo testnet); después entrará la llave real detrás de
// la misma interfaz.

export interface Firmante {
  /** Dirección pública (G...) de la persona. */
  direccion(): string;
  /** Firma una transacción en XDR base64 y devuelve el XDR firmado. */
  firmarTransaccion(xdr: string, passphrase: string): Promise<string>;
  /** Firma el texto (UTF-8) con la llave de la persona y devuelve la firma en base64. */
  firmarMensaje(texto: string): Promise<string>;
  /** Firma una entrada de autorización de Soroban (XDR base64) cuando la cuenta
   *  no es quien envía la transacción. Opcional: hoy basta `firmarTransaccion`. */
  firmarEntradaDeAutorizacion?(entradaXdr: string, passphrase: string): Promise<string>;
}
