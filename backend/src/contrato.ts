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
  telefono: string;
  /** `null` hasta que la persona escribe su nombre. */
  nombre: string | null;
  avisos: Avisos;
  creadaEn: string;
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
};

export type ParticipanteDeCirculo = {
  id: string;
  nombre: string;
  esYo: boolean;
  esOrganizador: boolean;
  unidoEn: string;
};

export type DetalleDeCirculo = ResumenDeCirculo & {
  /** Quienes ya entraron, la persona que lo creó primero. */
  participantes: ParticipanteDeCirculo[];
  /** El enlace para invitar. Solo mientras se está formando. */
  enlace: string | null;
};

/** Lo que ve cualquiera que abre el enlace: lo mínimo, sin teléfonos. */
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
};

export type RespuestaDeVerificar = { cuenta: Cuenta; esNueva: boolean };
export type RespuestaDeEntrar = { id: string; yaEstaba: boolean };

export type CuerpoDeCrearCirculo = {
  nombre: string;
  integrantes: number;
  cuota: number;
  moneda: 'pesos';
};
