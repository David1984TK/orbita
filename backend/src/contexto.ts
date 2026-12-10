import type { Enviador } from './auth/enviador';
import type { Base } from './base/conexion';
import type { Config } from './config';

/** Lo que necesitan los servicios. El reloj se inyecta para poder probar caducidades. */
export type Contexto = {
  db: Base;
  config: Config;
  enviador: Enviador;
  ahora: () => Date;
};
