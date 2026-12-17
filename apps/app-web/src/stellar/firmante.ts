// Quien firma por la persona. Las pantallas y `circulo.ts` solo conocen esta
// interfaz. En desarrollo la implementa `llaveDeDesarrollo.ts` (solo testnet);
// Pollar (wallet co-firmada, auto-custodia 1 de 1) entrará detrás de esta misma
// interfaz sin tocar pantallas: `direccion()` devolverá la cuenta de Pollar y
// `firmarTransaccion` llamará a su `signTx`.

export interface Firmante {
  /** Dirección pública (G...) de la persona. */
  direccion(): string;
  /** Firma una transacción en XDR base64 y devuelve el XDR firmado. */
  firmarTransaccion(xdr: string, passphrase: string): Promise<string>;
  /** Firma el texto (UTF-8) con la llave de la persona y devuelve la firma en base64.
   *  Sirve para demostrar al servidor que la dirección es suya. */
  firmarMensaje(texto: string): Promise<string>;
  /** Firma una entrada de autorización de Soroban (XDR base64) cuando la cuenta
   *  no es quien envía la transacción. Opcional: hoy todas las llamadas las envía
   *  la propia persona y basta con `firmarTransaccion`. */
  firmarEntradaDeAutorizacion?(entradaXdr: string, passphrase: string): Promise<string>;
}
