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
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

const marca = (nombre: string) => timestamp(nombre, { withTimezone: true, mode: 'date' });

export const cuentas = pgTable(
  'cuentas',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** Formato internacional: +52 y 10 dígitos. Es null cuando la cuenta se eliminó. */
    telefono: text('telefono').unique(),
    nombre: text('nombre'),
    creadaEn: marca('creada_en').notNull().defaultNow(),
    ultimoAcceso: marca('ultimo_acceso').notNull().defaultNow(),
    /** Anonimizada: sin teléfono ni nombre, pero sigue existiendo para los círculos. */
    eliminadaEn: marca('eliminada_en'),
  },
  (t) => [
    check('cuentas_telefono_formato', sql`${t.telefono} is null or ${t.telefono} ~ '^\\+[1-9][0-9]{7,14}$'`),
    check('cuentas_nombre_largo', sql`${t.nombre} is null or char_length(${t.nombre}) between 1 and 40`),
  ],
);

export const codigosDeVerificacion = pgTable(
  'codigos_de_verificacion',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    telefono: text('telefono').notNull(),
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
    index('codigos_telefono_idx').on(t.telefono, t.creadoEn),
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
  },
  (t) => [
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
