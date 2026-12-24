// El esquema de la base de datos. Está explicado en docs/plan-backend.md.
//
// Regla que no se negocia: aquí no vive ninguna llave ni ningún saldo. El dinero
// y los turnos son de los contratos; esta base guarda a las personas, sus
// sesiones y los círculos que se están formando.

import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

const marca = (nombre: string) => timestamp(nombre, { withTimezone: true, mode: 'date' });

export const cuentas = pgTable(
  'cuentas',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** En minúsculas y sin espacios (ver normalizarCorreo). Es null cuando la cuenta se eliminó. */
    correo: text('correo').unique(),
    nombre: text('nombre'),
    /** Dirección pública en Stellar (G de cuenta o C de contrato). Nunca una llave privada. */
    direccionStellar: text('direccion_stellar').unique(),
    creadaEn: marca('creada_en').notNull().defaultNow(),
    ultimoAcceso: marca('ultimo_acceso').notNull().defaultNow(),
    /** Anonimizada: sin correo ni nombre, pero sigue existiendo para los círculos. */
    eliminadaEn: marca('eliminada_en'),
  },
  (t) => [
    // Es una red de seguridad: la validación de verdad está en el dominio. Obliga a
    // que lo guardado sea una sola dirección en minúsculas.
    check(
      'cuentas_correo_formato',
      sql`${t.correo} is null or (${t.correo} = lower(${t.correo}) and char_length(${t.correo}) <= 254 and ${t.correo} ~ '^[^@[:space:],]+@[^@[:space:],]+[.][^@[:space:],]+$')`,
    ),
    check('cuentas_direccion_formato', sql`${t.direccionStellar} is null or ${t.direccionStellar} ~ '^[GC][A-Z2-7]{55}$'`),
    check('cuentas_nombre_largo', sql`${t.nombre} is null or char_length(${t.nombre}) between 1 and 40`),
  ],
);

export const codigosDeVerificacion = pgTable(
  'codigos_de_verificacion',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    correo: text('correo').notNull(),
    /** HMAC del código. El código en claro nunca se guarda. */
    codigoHash: text('codigo_hash').notNull(),
    intentos: smallint('intentos').notNull().default(0),
    creadoEn: marca('creado_en').notNull().defaultNow(),
    expiraEn: marca('expira_en').notNull(),
    usadoEn: marca('usado_en'),
    /** Hash del origen de la petición, para limitar envíos por origen. */
    ipHash: text('ip_hash').notNull(),
  },
  (t) => [
    index('codigos_correo_idx').on(t.correo, t.creadoEn),
    index('codigos_ip_idx').on(t.ipHash, t.creadoEn),
  ],
);

export const sesiones = pgTable(
  'sesiones',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    cuentaId: uuid('cuenta_id')
      .notNull()
      .references(() => cuentas.id),
    /** SHA-256 del token. El token solo vive en la cookie de la persona. */
    tokenHash: text('token_hash').notNull().unique(),
    creadaEn: marca('creada_en').notNull().defaultNow(),
    expiraEn: marca('expira_en').notNull(),
    revocadaEn: marca('revocada_en'),
    agente: text('agente'),
  },
  (t) => [index('sesiones_cuenta_idx').on(t.cuentaId)],
);

export const circulos = pgTable(
  'circulos',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** Aleatorio y largo: es lo que va en el enlace /c/<codigo>. */
    codigo: text('codigo').notNull().unique(),
    nombre: text('nombre').notNull(),
    moneda: text('moneda').notNull().default('pesos'),
    cuotaCentavos: bigint('cuota_centavos', { mode: 'number' }).notNull(),
    totalIntegrantes: smallint('total_integrantes').notNull(),
    /** formando: se está llenando. completo: ya entraron todas. cancelado: el creador lo canceló. */
    estado: text('estado').notNull().default('formando'),
    creadorId: uuid('creador_id')
      .notNull()
      .references(() => cuentas.id),
    creadoEn: marca('creado_en').notNull().defaultNow(),
    completadoEn: marca('completado_en'),
    /** Id (u32) del círculo gemelo en el contrato. Null hasta que el organizador lo registra. */
    circuloEnRed: integer('circulo_en_red'),
    /** En qué red vive el gemelo. Va junto con `circuloEnRed`. */
    red: text('red'),
  },
  (t) => [
    check('circulos_red_valida', sql`${t.red} is null or ${t.red} in ('testnet')`),
    check('circulos_red_completa', sql`(${t.circuloEnRed} is null) = (${t.red} is null)`),
    check('circulos_en_red_positivo', sql`${t.circuloEnRed} is null or ${t.circuloEnRed} >= 0`),
    // Un círculo del contrato solo puede pertenecer a un círculo del servidor.
    uniqueIndex('circulos_red_id_unico').on(t.red, t.circuloEnRed),
    check('circulos_integrantes_rango', sql`${t.totalIntegrantes} between 5 and 15`),
    check('circulos_cuota_positiva', sql`${t.cuotaCentavos} > 0`),
    check('circulos_estado_valido', sql`${t.estado} in ('formando', 'completo', 'cancelado')`),
    check('circulos_moneda_valida', sql`${t.moneda} in ('pesos')`),
    check('circulos_nombre_largo', sql`char_length(${t.nombre}) between 1 and 40`),
    index('circulos_creador_idx').on(t.creadorId),
  ],
);

export const integrantes = pgTable(
  'integrantes',
  {
    circuloId: uuid('circulo_id')
      .notNull()
      .references(() => circulos.id),
    cuentaId: uuid('cuenta_id')
      .notNull()
      .references(() => cuentas.id),
    unidoEn: marca('unido_en').notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.circuloId, t.cuentaId] }),
    index('integrantes_cuenta_idx').on(t.cuentaId),
  ],
);

/**
 * Qué versión del aviso de privacidad aceptó cada cuenta y cuándo. Una fila por
 * cuenta y versión: si el aviso cambia, la persona acepta la nueva y se agrega otra.
 */
export const consentimientos = pgTable(
  'consentimientos',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    cuentaId: uuid('cuenta_id')
      .notNull()
      .references(() => cuentas.id),
    version: text('version').notNull(),
    aceptadoEn: marca('aceptado_en').notNull().defaultNow(),
  },
  (t) => [unique('consentimientos_cuenta_version').on(t.cuentaId, t.version)],
);

export const preferenciasDeAvisos = pgTable('preferencias_de_avisos', {
  cuentaId: uuid('cuenta_id')
    .primaryKey()
    .references(() => cuentas.id),
  recordatorioAporte: boolean('recordatorio_aporte').notNull().default(true),
  cercaMiTurno: boolean('cerca_mi_turno').notNull().default(true),
  atrasoDelGrupo: boolean('atraso_del_grupo').notNull().default(true),
});

/** Registro que solo se agrega, nunca se edita. */
export const eventos = pgTable(
  'eventos',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    cuentaId: uuid('cuenta_id').references(() => cuentas.id),
    tipo: text('tipo').notNull(),
    datos: jsonb('datos').notNull().default(sql`'{}'::jsonb`),
    creadoEn: marca('creado_en').notNull().defaultNow(),
  },
  (t) => [index('eventos_cuenta_idx').on(t.cuentaId, t.creadoEn)],
);

/**
 * Entregas del grifo de pruebas (solo testnet): sirve para el límite de una cada
 * 24 h. Guarda el hash de la transacción, que es público; nada más.
 */
export const entregasDePrueba = pgTable(
  'entregas_de_prueba',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    cuentaId: uuid('cuenta_id')
      .notNull()
      .references(() => cuentas.id),
    /** Unidades enteras de PESOS (sin los 7 decimales). */
    pesos: integer('pesos').notNull(),
    hashDeRed: text('hash_de_red'),
    creadaEn: marca('creada_en').notNull().defaultNow(),
  },
  (t) => [index('entregas_cuenta_idx').on(t.cuentaId, t.creadaEn)],
);

/**
 * Retos para probar que la persona controla la dirección que registra: un nonce
 * de un solo uso, ligado a la cuenta y con vencimiento corto.
 */
export const retosDeDireccion = pgTable(
  'retos_de_direccion',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    cuentaId: uuid('cuenta_id')
      .notNull()
      .references(() => cuentas.id),
    nonce: text('nonce').notNull().unique(),
    creadoEn: marca('creado_en').notNull().defaultNow(),
    expiraEn: marca('expira_en').notNull(),
    usadoEn: marca('usado_en'),
  },
  (t) => [index('retos_cuenta_idx').on(t.cuentaId, t.creadoEn)],
);

/**
 * Intentos recientes de ver o usar enlaces de invitación, para frenar el tanteo
 * masivo de códigos. Guarda `ip_hash` (HMAC, nunca la IP en claro) o `cuenta.id`.
 */
export const intentosDeInvitacion = pgTable(
  'intentos_de_invitacion',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tipo: text('tipo').notNull(),
    sujeto: text('sujeto').notNull(),
    creadoEn: marca('creado_en').notNull().defaultNow(),
  },
  (t) => [
    check('intentos_invitacion_tipo_valido', sql`${t.tipo} in ('consulta', 'entrada')`),
    index('intentos_invitacion_sujeto_idx').on(t.tipo, t.sujeto, t.creadoEn),
  ],
);
