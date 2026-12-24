// Límites para consultar enlaces de invitación (por origen) y entrar a un
// círculo (por cuenta), siguiendo el mismo esquema que los códigos de acceso.
// Nunca se guarda la IP en claro: solo su HMAC con el secreto del servidor, y
// las filas fuera de la ventana activa se borran al instante y en la limpieza.

import { and, count, eq, gt, lte } from 'drizzle-orm';
import { hashDeOrigen } from '../auth/codigos';
import { intentosDeInvitacion as intentos } from '../base/esquema';
import type { Contexto } from '../contexto';

async function consumirIntento(
  ctx: Contexto,
  tipo: 'consulta' | 'entrada',
  sujeto: string,
  maximo: number,
  ventanaMs: number,
): Promise<boolean> {
  const ahora = ctx.ahora();
  const desde = new Date(ahora.getTime() - ventanaMs);

  return ctx.db.transaction(async (tx) => {
    // No conservamos huellas de origen ni de intentos más allá de la ventana.
    await tx
      .delete(intentos)
      .where(and(eq(intentos.tipo, tipo), eq(intentos.sujeto, sujeto), lte(intentos.creadoEn, desde)));

    const [actual] = await tx
      .select({ n: count() })
      .from(intentos)
      .where(and(eq(intentos.tipo, tipo), eq(intentos.sujeto, sujeto), gt(intentos.creadoEn, desde)));

    if ((actual?.n ?? 0) >= maximo) return false;

    await tx.insert(intentos).values({ tipo, sujeto, creadoEn: ahora });
    return true;
  });
}

/** `true` si este origen (IP firmada con HMAC) aún puede consultar invitaciones. */
export function permitirConsultaDeInvitacion(ctx: Contexto, ip: string): Promise<boolean> {
  const { ventanaMs, consultasPorIp } = ctx.config.limitesDeInvitacion;
  return consumirIntento(ctx, 'consulta', hashDeOrigen(ctx, ip), consultasPorIp, ventanaMs);
}

/** `true` si esta cuenta aún puede intentar entrar mediante un código de invitación. */
export function permitirEntradaDeInvitacion(ctx: Contexto, cuentaId: string): Promise<boolean> {
  const { ventanaMs, entradasPorCuenta } = ctx.config.limitesDeInvitacion;
  return consumirIntento(ctx, 'entrada', cuentaId, entradasPorCuenta, ventanaMs);
}
