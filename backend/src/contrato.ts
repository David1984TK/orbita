// Lo que la API le entrega a la app web. Solo tipos: la web los importa con el
// alias `@api` y así, si cambia una respuesta aquí, el compilador avisa allá.
// No debe importar nada que no sea un tipo.

export type Avisos = {
  recordatorioAporte: boolean;
  cercaMiTurno: boolean;
  atrasoDelGrupo: boolean;
};

export type Cuenta = {
  id: string;
  /** Formato +52XXXXXXXXXX. Es el de quien mira su propia cuenta. */
  correo: string;
  /** `null` hasta que la persona escribe su nombre. */
  nombre: string | null;
  avisos: Avisos;
  creadaEn: string;
  /** Dirección pública en Stellar (G... o C...). `null` hasta que la persona la registra. */
  direccion: string | null;
};

export type EstadoDeCirculo = 'formando' | 'completo' | 'cancelado';

export type ResumenDeCirculo = {
  id: string;
  nombre: string;
  moneda: 'pesos';
  /** Pesos enteros por semana. */
  cuotaSemanal: number;
  /** Cuántas personas tendrá el círculo cuando esté lleno. */
  integrantes: number;
  /** Cuántas ya entraron. */
  entraron: number;
  estado: EstadoDeCirculo;
  soyOrganizador: boolean;
  creadoEn: string;
  /** Id del círculo gemelo en el contrato. `null` hasta que el organizador lo registra. */
  circuloEnRed: number | null;
  /** Red donde vive el gemelo. `null` si todavía no está en red. */
  red: 'testnet' | null;
};

export type ParticipanteDeCirculo = {
  id: string;
  nombre: string;
  esYo: boolean;
  esOrganizador: boolean;
  unidoEn: string;
  /** Solo la dirección pública. `null` si aún no la registró. */
  direccion: string | null;
};

export type DetalleDeCirculo = ResumenDeCirculo & {
  /** Quienes ya entraron, la persona que lo creó primero. */
  participantes: ParticipanteDeCirculo[];
  /** El enlace para invitar. Solo mientras se está formando. */
  enlace: string | null;
};

/** Lo que ve cualquiera que abre el enlace: lo mínimo, sin correos. */
export type VistaDeInvitacion = {
  nombre: string;
  moneda: 'pesos';
  cuotaSemanal: number;
  integrantes: number;
  lugaresLibres: number;
  estado: EstadoDeCirculo;
  /** Solo el primer nombre de quien lo creó. */
  organizador: string;
  /** Si quien mira ya está dentro, el id para abrirlo. */
  yaEntre: string | null;
};

export type ErrorDeApi = {
  error: string;
  mensaje: string;
  segundos?: number;
  /** Con `espera` o `sin_confirmar` del grifo: cuándo se puede pedir de nuevo (ISO). */
  proximaEn?: string;
};

export type RespuestaDeVerificar = { cuenta: Cuenta; esNueva: boolean };
export type RespuestaDeEntrar = { id: string; yaEstaba: boolean };

export type CuerpoDeCrearCirculo = {
  nombre: string;
  integrantes: number;
  cuota: number;
  moneda: 'pesos';
};

/**
 * Prueba de propiedad de la dirección (solo cuentas G por ahora).
 * 1. GET /api/yo/direccion/reto -> { reto: "Órbita testnet: <nonce>", expiraEn }. Un solo uso, vence en 5 min.
 * 2. La web firma los bytes UTF-8 de `reto` tal cual (Keypair.sign, ed25519 sin prefijos) y manda la firma en base64.
 * 3. PUT /api/yo/direccion { direccion, firma }.
 */
export type RespuestaDeReto = { reto: string; expiraEn: string };
export type CuerpoDeDireccion = { direccion: string; firma: string };
export type RespuestaDeDireccion = { cuenta: Cuenta };

export type CuerpoDeRegistrarEnRed = { circuloEnRed: number };
export type RespuestaDeRegistrarEnRed = { circulo: DetalleDeCirculo };

/** Respuesta de `POST /api/pruebas/pesos`. */
export type RespuestaDeGrifo = {
  pesos: number;
  moneda: 'PESOS';
  /** Hash público de la transacción en la red. */
  hash: string;
  /** Cuándo podrá pedir de nuevo (ISO). */
  proximaEn: string;
};
