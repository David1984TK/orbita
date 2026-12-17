// Las cuentas: crear al verificar el correo, perfil, avisos y eliminación.

import { and, eq, inArray } from 'drizzle-orm';
import { cerrarTodasLasSesiones } from './auth/sesiones';
import { circulos, consentimientos, cuentas, eventos, integrantes, preferenciasDeAvisos, retosDeDireccion } from './base/esquema';
import type { Avisos, Cuenta } from './contrato';
import type { Contexto } from './contexto';

export async function registrarEvento(
  ctx: Contexto,
  cuentaId: string | null,
  tipo: string,
  datos: Record<string, unknown> = {},
): Promise<void> {
  await ctx.db.insert(eventos).values({ cuentaId, tipo, datos, creadoEn: ctx.ahora() });
}

/** Busca la cuenta de un correo ya verificado, o la crea si es la primera vez. */
export async function cuentaDeCorreoVerificado(
  ctx: Contexto,
  correo: string,
): Promise<{ cuentaId: string; esNueva: boolean }> {
  const ahora = ctx.ahora();
  const [creada] = await ctx.db
    .insert(cuentas)
    .values({ correo, creadaEn: ahora, ultimoAcceso: ahora })
    .onConflictDoNothing()
    .returning({ id: cuentas.id });

  if (creada) {
    await ctx.db.insert(preferenciasDeAvisos).values({ cuentaId: creada.id });
    await registrarEvento(ctx, creada.id, 'cuenta_creada');
    return { cuentaId: creada.id, esNueva: true };
  }

  const [existente] = await ctx.db
    .update(cuentas)
    .set({ ultimoAcceso: ahora })
    .where(eq(cuentas.correo, correo))
    .returning({ id: cuentas.id });
  if (!existente) throw new Error('No se pudo abrir la cuenta.');
  return { cuentaId: existente.id, esNueva: false };
}

/** Deja constancia de que la persona aceptó esta versión del aviso. No repite si ya la había aceptado. */
export async function registrarConsentimiento(ctx: Contexto, cuentaId: string, version: string): Promise<void> {
  const [nuevo] = await ctx.db
    .insert(consentimientos)
    .values({ cuentaId, version, aceptadoEn: ctx.ahora() })
    .onConflictDoNothing()
    .returning({ id: consentimientos.id });
  if (nuevo) await registrarEvento(ctx, cuentaId, 'aviso_aceptado', { version });
}

export async function obtenerCuenta(ctx: Contexto, cuentaId: string): Promise<Cuenta | null> {
  const [fila] = await ctx.db
    .select({
      id: cuentas.id,
      correo: cuentas.correo,
      nombre: cuentas.nombre,
      direccion: cuentas.direccionStellar,
      creadaEn: cuentas.creadaEn,
      recordatorioAporte: preferenciasDeAvisos.recordatorioAporte,
      cercaMiTurno: preferenciasDeAvisos.cercaMiTurno,
      atrasoDelGrupo: preferenciasDeAvisos.atrasoDelGrupo,
    })
    .from(cuentas)
    .leftJoin(preferenciasDeAvisos, eq(preferenciasDeAvisos.cuentaId, cuentas.id))
    .where(eq(cuentas.id, cuentaId))
    .limit(1);
  if (!fila || !fila.correo) return null;
  return {
    id: fila.id,
    correo: fila.correo,
    nombre: fila.nombre,
    direccion: fila.direccion,
    creadaEn: fila.creadaEn.toISOString(),
    avisos: {
      recordatorioAporte: fila.recordatorioAporte ?? true,
      cercaMiTurno: fila.cercaMiTurno ?? true,
      atrasoDelGrupo: fila.atrasoDelGrupo ?? true,
    },
  };
}

export async function actualizarPerfil(
  ctx: Contexto,
  cuentaId: string,
  cambios: { nombre?: string; avisos?: Partial<Avisos> },
): Promise<void> {
  await ctx.db.transaction(async (tx) => {
    if (cambios.nombre !== undefined) {
      await tx.update(cuentas).set({ nombre: cambios.nombre }).where(eq(cuentas.id, cuentaId));
    }
    if (cambios.avisos && Object.keys(cambios.avisos).length > 0) {
      await tx.update(preferenciasDeAvisos).set(cambios.avisos).where(eq(preferenciasDeAvisos.cuentaId, cuentaId));
    }
  });
}

/**
 * Elimina la cuenta anonimizándola: se borran correo y nombre, se cierran las
 * sesiones y se sale de los círculos que todavía se están formando (los que la
 * persona organizaba se cancelan). Los círculos completos conservan su lugar,
 * ahora sin nombre, para no dejarlos incoherentes.
 */
export async function eliminarCuenta(ctx: Contexto, cuentaId: string): Promise<void> {
  const ahora = ctx.ahora();
  await ctx.db.transaction(async (tx) => {
    // Lo que la persona organizaba y todavía se llenaba se cancela.
    await tx
      .update(circulos)
      .set({ estado: 'cancelado' })
      .where(and(eq(circulos.creadorId, cuentaId), eq(circulos.estado, 'formando')));
    // Y sale de los demás círculos que se están llenando, para liberar su lugar.
    await tx.delete(integrantes).where(
      and(
        eq(integrantes.cuentaId, cuentaId),
        inArray(
          integrantes.circuloId,
          tx.select({ id: circulos.id }).from(circulos).where(eq(circulos.estado, 'formando')),
        ),
      ),
    );
    await tx.delete(retosDeDireccion).where(eq(retosDeDireccion.cuentaId, cuentaId));
    await tx.delete(preferenciasDeAvisos).where(eq(preferenciasDeAvisos.cuentaId, cuentaId));
    await tx
      .update(cuentas)
      .set({ correo: null, nombre: null, direccionStellar: null, eliminadaEn: ahora })
      .where(eq(cuentas.id, cuentaId));
  });
  await cerrarTodasLasSesiones(ctx, cuentaId);
  await registrarEvento(ctx, cuentaId, 'cuenta_eliminada');
}
