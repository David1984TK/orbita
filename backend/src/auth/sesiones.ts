// Sesiones. El token solo vive en la cookie de la persona; en la base está su
// hash, así que quien lea la base no puede entrar como nadie.

import { and, eq, gt, isNull } from 'drizzle-orm';
import { cuentas, sesiones } from '../base/esquema';
import type { Contexto } from '../contexto';
import { sha256, tokenAleatorio } from './cripto';

export const DURACION_DE_SESION_MS = 30 * 24 * 60 * 60 * 1000;
/** Si a la sesión le quedan menos días que estos, se renueva al usarla. */
const RENOVAR_SI_QUEDA_MENOS_MS = 15 * 24 * 60 * 60 * 1000;

export async function abrirSesion(
  ctx: Contexto,
  cuentaId: string,
  agente: string | null,
): Promise<{ token: string; expiraEn: Date }> {
  const token = tokenAleatorio();
  const ahora = ctx.ahora();
  const expiraEn = new Date(ahora.getTime() + DURACION_DE_SESION_MS);
  await ctx.db.insert(sesiones).values({
    cuentaId,
    tokenHash: sha256(token),
    creadaEn: ahora,
    expiraEn,
    agente: agente?.slice(0, 200) ?? null,
  });
  return { token, expiraEn };
}

export type SesionActiva = {
  cuentaId: string;
  /** Si la sesión se renovó en esta petición, la nueva fecha para la cookie. */
  renovadaHasta: Date | null;
};

/** La sesión del token, o `null` si no existe, se revocó, caducó o la cuenta se eliminó. */
export async function buscarSesion(ctx: Contexto, token: string): Promise<SesionActiva | null> {
  const ahora = ctx.ahora();
  const [fila] = await ctx.db
    .select({ id: sesiones.id, cuentaId: sesiones.cuentaId, expiraEn: sesiones.expiraEn })
    .from(sesiones)
    .innerJoin(cuentas, eq(cuentas.id, sesiones.cuentaId))
    .where(
      and(eq(sesiones.tokenHash, sha256(token)), isNull(sesiones.revocadaEn), gt(sesiones.expiraEn, ahora), isNull(cuentas.eliminadaEn)),
    )
    .limit(1);
  if (!fila) return null;

  if (fila.expiraEn.getTime() - ahora.getTime() < RENOVAR_SI_QUEDA_MENOS_MS) {
    const nueva = new Date(ahora.getTime() + DURACION_DE_SESION_MS);
    await ctx.db.update(sesiones).set({ expiraEn: nueva }).where(eq(sesiones.id, fila.id));
    return { cuentaId: fila.cuentaId, renovadaHasta: nueva };
  }
  return { cuentaId: fila.cuentaId, renovadaHasta: null };
}

export async function cerrarSesion(ctx: Contexto, token: string): Promise<void> {
  await ctx.db
    .update(sesiones)
    .set({ revocadaEn: ctx.ahora() })
    .where(and(eq(sesiones.tokenHash, sha256(token)), isNull(sesiones.revocadaEn)));
}

export async function cerrarTodasLasSesiones(ctx: Contexto, cuentaId: string): Promise<void> {
  await ctx.db
    .update(sesiones)
    .set({ revocadaEn: ctx.ahora() })
    .where(and(eq(sesiones.cuentaId, cuentaId), isNull(sesiones.revocadaEn)));
}
