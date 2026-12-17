import type { Enviador } from './auth/enviador';
import type { Base } from './base/conexion';
import type { Config } from './config';
import type { Cadena, Grifo } from './red/tipos';

/** Lo que necesitan los servicios. El reloj se inyecta para poder probar caducidades. */
export type Contexto = {
  db: Base;
  config: Config;
  enviador: Enviador;
  /** Lectura de la red de Stellar (el contrato `circulo`). */
  cadena: Cadena;
  /** Grifo de PESOS de prueba. `null` si no hay llave del emisor o no es testnet. */
  grifo: Grifo | null;
  ahora: () => Date;
};
