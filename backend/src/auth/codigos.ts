// Códigos de verificación por WhatsApp. Las reglas están en docs/plan-backend.md.

import { and, count, desc, eq, gt, isNull, lt, ne, sql } from 'drizzle-orm';
import { codigosDeVerificacion as codigos } from '../base/esquema';
import type { Contexto } from '../contexto';
import { codigoDeSeisDigitos, hmac, iguales } from './cripto';

export const VIGENCIA_DEL_CODIGO_MS = 5 * 60 * 1000;
export const INTENTOS_POR_CODIGO = 5;
/** Lo mismo que la cuenta atrás de la pantalla de entrada. */
export const ESPERA_ENTRE_ENVIOS_S = 45;
export const ENVIOS_POR_HORA_Y_TELEFONO = 5;
export const ENVIOS_POR_HORA_Y_ORIGEN = 20;

export type ResultadoDePedir =
  | { tipo: 'enviado' }
  | { tipo: 'espera'; segundos: number }
  | { tipo: 'limite' };

const firmaDelCodigo = (ctx: Contexto, telefono: string, codigo: string) =>
  hmac(ctx.config.secretoDeCodigos, `codigo:${telefono}:${codigo}`);

export const hashDeOrigen = (ctx: Contexto, ip: string) => hmac(ctx.config.secretoDeCodigos, `origen:${ip}`);

export async function pedirCodigo(
  ctx: Contexto,
  datos: { telefono: string; ip: string },
): Promise<ResultadoDePedir> {
  const { db } = ctx;
  const ahora = ctx.ahora();
  const ipHash = hashDeOrigen(ctx, datos.ip);
  const haceUnaHora = new Date(ahora.getTime() - 60 * 60 * 1000);

  const [ultimo] = await db
    .select({ creadoEn: codigos.creadoEn })
    .from(codigos)
    .where(eq(codigos.telefono, datos.telefono))
    .orderBy(desc(codigos.creadoEn))
    .limit(1);
  if (ultimo) {
    const faltan = ESPERA_ENTRE_ENVIOS_S - Math.floor((ahora.getTime() - ultimo.creadoEn.getTime()) / 1000);
    if (faltan > 0) return { tipo: 'espera', segundos: faltan };
  }

  const [porTelefono] = await db
    .select({ n: count() })
    .from(codigos)
    .where(and(eq(codigos.telefono, datos.telefono), gt(codigos.creadoEn, haceUnaHora)));
  const [porOrigen] = await db
    .select({ n: count() })
    .from(codigos)
    .where(and(eq(codigos.ipHash, ipHash), gt(codigos.creadoEn, haceUnaHora)));
  if ((porTelefono?.n ?? 0) >= ENVIOS_POR_HORA_Y_TELEFONO || (porOrigen?.n ?? 0) >= ENVIOS_POR_HORA_Y_ORIGEN) {
    return { tipo: 'limite' };
  }

  const codigo = codigoDeSeisDigitos();
  const nuevo = await db.transaction(async (tx) => {
    const [fila] = await tx
      .insert(codigos)
      .values({
        telefono: datos.telefono,
        codigoHash: firmaDelCodigo(ctx, datos.telefono, codigo),
        creadoEn: ahora,
        expiraEn: new Date(ahora.getTime() + VIGENCIA_DEL_CODIGO_MS),
        ipHash,
      })
      .returning({ id: codigos.id });
    if (!fila) throw new Error('No se pudo guardar el código.');
    // Pedir uno nuevo deja sin efecto los anteriores.
    await tx
      .update(codigos)
      .set({ usadoEn: ahora })
      .where(and(eq(codigos.telefono, datos.telefono), isNull(codigos.usadoEn), ne(codigos.id, fila.id)));
    return fila;
  });

  try {
    await ctx.enviador.enviarCodigo(datos.telefono, codigo);
  } catch (error) {
    // Si no salió, no cuenta: la persona no recibió nada y podrá volver a pedir.
    await db.delete(codigos).where(eq(codigos.id, nuevo.id));
    throw error;
  }
  return { tipo: 'enviado' };
}

/**
 * `true` si el código es el último que se mandó a ese teléfono, no ha caducado,
 * no se ha usado y quedan intentos. Cada comparación gasta un intento aunque
 * falle, y se gasta ANTES de comparar para que mil peticiones a la vez no
 * puedan probar mil códigos.
 */
export async function consumirCodigo(
  ctx: Contexto,
  datos: { telefono: string; codigo: string },
): Promise<boolean> {
  const { db } = ctx;
  const ahora = ctx.ahora();

  const [vigente] = await db
    .select({ id: codigos.id })
    .from(codigos)
    .where(
      and(
        eq(codigos.telefono, datos.telefono),
        isNull(codigos.usadoEn),
        gt(codigos.expiraEn, ahora),
        lt(codigos.intentos, INTENTOS_POR_CODIGO),
      ),
    )
    .orderBy(desc(codigos.creadoEn))
    .limit(1);
  if (!vigente) return false;

  const [intento] = await db
    .update(codigos)
    .set({ intentos: sql`${codigos.intentos} + 1` })
    .where(and(eq(codigos.id, vigente.id), isNull(codigos.usadoEn), lt(codigos.intentos, INTENTOS_POR_CODIGO)))
    .returning({ codigoHash: codigos.codigoHash });
  if (!intento) return false;

  if (!iguales(intento.codigoHash, firmaDelCodigo(ctx, datos.telefono, datos.codigo))) return false;

  // Un código sirve una sola vez, aunque lleguen dos peticiones correctas juntas.
  const [usado] = await db
    .update(codigos)
    .set({ usadoEn: ahora })
    .where(and(eq(codigos.id, vigente.id), isNull(codigos.usadoEn)))
    .returning({ id: codigos.id });
  return Boolean(usado);
}
