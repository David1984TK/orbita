// Círculos que se están formando: crear, invitar, entrar y ver quién ya entró.
//
// Aquí NO se asignan turnos ni se registran aportes: son del contrato (ver
// docs/plan-backend.md). Cuando entra la última persona el círculo queda
// "completo" y espera.

import { and, asc, count, desc, eq, inArray } from 'drizzle-orm';
import { MAX_NOMBRE, validarBorrador } from '@dominio';
import type { ErroresDelBorrador } from '@dominio';
import { codigoDeCirculo } from '../auth/cripto';
import { circulos, cuentas, integrantes } from '../base/esquema';
import type { Contexto } from '../contexto';
import { registrarEvento } from '../cuentas';
import type {
  DetalleDeCirculo,
  EstadoDeCirculo,
  ParticipanteDeCirculo,
  ResumenDeCirculo,
  VistaDeInvitacion,
} from '../contrato';

/** Para que nadie llene la base de círculos a medias. */
export const MAX_CIRCULOS_FORMANDO_POR_PERSONA = 10;
export const MAX_CUOTA = 999_999;

type Fila = typeof circulos.$inferSelect;

const aPesos = (centavos: number) => Math.round(centavos / 100);
const enlaceDe = (ctx: Contexto, codigo: string) => `${ctx.config.urlPublica}${ctx.config.rutaDeLaApp}/c/${codigo}`;
const estadoDe = (fila: Fila): EstadoDeCirculo => fila.estado as EstadoDeCirculo;

async function contarIntegrantes(ctx: Contexto, ids: string[]): Promise<Map<string, number>> {
  const mapa = new Map<string, number>();
  if (ids.length === 0) return mapa;
  const filas = await ctx.db
    .select({ id: integrantes.circuloId, n: count() })
    .from(integrantes)
    .where(inArray(integrantes.circuloId, ids))
    .groupBy(integrantes.circuloId);
  for (const f of filas) mapa.set(f.id, f.n);
  return mapa;
}

function resumenDe(fila: Fila, entraron: number, cuentaId: string): ResumenDeCirculo {
  return {
    id: fila.id,
    nombre: fila.nombre,
    moneda: 'pesos',
    cuotaSemanal: aPesos(fila.cuotaCentavos),
    integrantes: fila.totalIntegrantes,
    entraron,
    estado: estadoDe(fila),
    soyOrganizador: fila.creadorId === cuentaId,
    creadoEn: fila.creadoEn.toISOString(),
    circuloEnRed: fila.circuloEnRed,
    red: fila.red === 'testnet' ? 'testnet' : null,
  };
}

export type ResultadoDeCrear =
  | { ok: true; id: string }
  | { ok: false; motivo: 'falta_nombre' }
  | { ok: false; motivo: 'invalido'; errores: ErroresDelBorrador }
  | { ok: false; motivo: 'limite' };

export async function crearCirculo(
  ctx: Contexto,
  cuenta: { id: string; nombre: string | null },
  datos: { nombre: string; integrantes: number; cuota: number; moneda: 'pesos' },
): Promise<ResultadoDeCrear> {
  if (!cuenta.nombre) return { ok: false, motivo: 'falta_nombre' };

  const borrador = { ...datos, nombre: datos.nombre.trim() };
  const errores = validarBorrador(borrador);
  if (!Number.isInteger(borrador.cuota) || borrador.cuota > MAX_CUOTA) {
    errores.cuota = 'Escribe una cuota en pesos enteros, de hasta 6 dígitos.';
  }
  if (borrador.nombre.length > MAX_NOMBRE) errores.nombre = `El nombre puede tener hasta ${MAX_NOMBRE} letras.`;
  if (Object.keys(errores).length > 0) return { ok: false, motivo: 'invalido', errores };

  const [abiertos] = await ctx.db
    .select({ n: count() })
    .from(circulos)
    .where(and(eq(circulos.creadorId, cuenta.id), eq(circulos.estado, 'formando')));
  if ((abiertos?.n ?? 0) >= MAX_CIRCULOS_FORMANDO_POR_PERSONA) return { ok: false, motivo: 'limite' };

  const ahora = ctx.ahora();
  for (let intento = 0; intento < 5; intento += 1) {
    const creado = await ctx.db.transaction(async (tx) => {
      const [fila] = await tx
        .insert(circulos)
        .values({
          codigo: codigoDeCirculo(),
          nombre: borrador.nombre,
          moneda: borrador.moneda,
          cuotaCentavos: borrador.cuota * 100,
          totalIntegrantes: borrador.integrantes,
          creadorId: cuenta.id,
          creadoEn: ahora,
        })
        .onConflictDoNothing({ target: circulos.codigo })
        .returning({ id: circulos.id });
      if (!fila) return null; // El código ya existía (casi imposible): se reintenta con otro.
      await tx.insert(integrantes).values({ circuloId: fila.id, cuentaId: cuenta.id, unidoEn: ahora });
      return fila;
    });
    if (creado) {
      await registrarEvento(ctx, cuenta.id, 'circulo_creado', { circuloId: creado.id });
      return { ok: true, id: creado.id };
    }
  }
  throw new Error('No se pudo generar un código de círculo único.');
}

/** Los círculos de la persona (los que se están formando y los completos), el más nuevo primero. */
export async function misCirculos(ctx: Contexto, cuentaId: string): Promise<ResumenDeCirculo[]> {
  const filas = await ctx.db
    .select({ circulo: circulos })
    .from(integrantes)
    .innerJoin(circulos, eq(circulos.id, integrantes.circuloId))
    .where(and(eq(integrantes.cuentaId, cuentaId), inArray(circulos.estado, ['formando', 'completo'])))
    .orderBy(desc(circulos.creadoEn));
  const cuentas_ = await contarIntegrantes(ctx, filas.map((f) => f.circulo.id));
  return filas.map(({ circulo }) => resumenDe(circulo, cuentas_.get(circulo.id) ?? 0, cuentaId));
}

/** El detalle de un círculo, solo para quien está dentro. Para cualquier otra persona es `null`. */
export async function detalleDeCirculo(
  ctx: Contexto,
  cuentaId: string,
  circuloId: string,
): Promise<DetalleDeCirculo | null> {
  const [fila] = await ctx.db.select().from(circulos).where(eq(circulos.id, circuloId)).limit(1);
  if (!fila) return null;

  const gente = await ctx.db
    .select({ id: cuentas.id, nombre: cuentas.nombre, direccion: cuentas.direccionStellar, unidoEn: integrantes.unidoEn })
    .from(integrantes)
    .innerJoin(cuentas, eq(cuentas.id, integrantes.cuentaId))
    .where(eq(integrantes.circuloId, circuloId))
    .orderBy(asc(integrantes.unidoEn));
  if (!gente.some((g) => g.id === cuentaId)) return null;

  const participantes: ParticipanteDeCirculo[] = gente.map((g) => ({
    id: g.id,
    nombre: g.nombre ?? 'Persona que eliminó su cuenta',
    esYo: g.id === cuentaId,
    esOrganizador: g.id === fila.creadorId,
    unidoEn: g.unidoEn.toISOString(),
    direccion: g.direccion,
  }));
  return {
    ...resumenDe(fila, gente.length, cuentaId),
    participantes,
    enlace: fila.estado === 'formando' ? enlaceDe(ctx, fila.codigo) : null,
  };
}

/** Lo que ve cualquiera que abre el enlace: sin correos y solo el primer nombre de quien lo creó. */
export async function vistaDeInvitacion(
  ctx: Contexto,
  codigo: string,
  cuentaId: string | null,
): Promise<VistaDeInvitacion | null> {
  const [fila] = await ctx.db
    .select({ circulo: circulos, organizador: cuentas.nombre })
    .from(circulos)
    .innerJoin(cuentas, eq(cuentas.id, circulos.creadorId))
    .where(eq(circulos.codigo, codigo))
    .limit(1);
  if (!fila) return null;

  const entraron = (await contarIntegrantes(ctx, [fila.circulo.id])).get(fila.circulo.id) ?? 0;
  let yaEntre: string | null = null;
  if (cuentaId) {
    const [miembro] = await ctx.db
      .select({ id: integrantes.circuloId })
      .from(integrantes)
      .where(and(eq(integrantes.circuloId, fila.circulo.id), eq(integrantes.cuentaId, cuentaId)))
      .limit(1);
    if (miembro) yaEntre = fila.circulo.id;
  }
  return {
    nombre: fila.circulo.nombre,
    moneda: 'pesos',
    cuotaSemanal: aPesos(fila.circulo.cuotaCentavos),
    integrantes: fila.circulo.totalIntegrantes,
    lugaresLibres: Math.max(0, fila.circulo.totalIntegrantes - entraron),
    estado: estadoDe(fila.circulo),
    organizador: (fila.organizador ?? 'Alguien').split(/\s+/)[0] ?? 'Alguien',
    yaEntre,
  };
}

export type ResultadoDeEntrar =
  | { ok: true; id: string; yaEstaba: boolean }
  | { ok: false; motivo: 'falta_nombre' | 'no_existe' | 'cancelado' | 'lleno' };

export async function entrarAlCirculo(
  ctx: Contexto,
  cuenta: { id: string; nombre: string | null },
  codigo: string,
): Promise<ResultadoDeEntrar> {
  if (!cuenta.nombre) return { ok: false, motivo: 'falta_nombre' };
  const ahora = ctx.ahora();

  const resultado = await ctx.db.transaction(async (tx): Promise<ResultadoDeEntrar> => {
    // Se bloquea la fila del círculo: si dos personas toman el último lugar a la
    // vez, la segunda espera y ve que ya se llenó.
    const [fila] = await tx.select().from(circulos).where(eq(circulos.codigo, codigo)).for('update').limit(1);
    if (!fila) return { ok: false, motivo: 'no_existe' };

    const [yaEsta] = await tx
      .select({ id: integrantes.circuloId })
      .from(integrantes)
      .where(and(eq(integrantes.circuloId, fila.id), eq(integrantes.cuentaId, cuenta.id)))
      .limit(1);
    if (yaEsta) return { ok: true, id: fila.id, yaEstaba: true };

    if (fila.estado === 'cancelado') return { ok: false, motivo: 'cancelado' };
    const [{ n } = { n: 0 }] = await tx
      .select({ n: count() })
      .from(integrantes)
      .where(eq(integrantes.circuloId, fila.id));
    if (fila.estado !== 'formando' || n >= fila.totalIntegrantes) return { ok: false, motivo: 'lleno' };

    await tx.insert(integrantes).values({ circuloId: fila.id, cuentaId: cuenta.id, unidoEn: ahora });
    if (n + 1 >= fila.totalIntegrantes) {
      await tx.update(circulos).set({ estado: 'completo', completadoEn: ahora }).where(eq(circulos.id, fila.id));
    }
    return { ok: true, id: fila.id, yaEstaba: false };
  });

  if (resultado.ok && !resultado.yaEstaba) {
    await registrarEvento(ctx, cuenta.id, 'circulo_entrada', { circuloId: resultado.id });
  }
  return resultado;
}

/** Solo quien lo creó, y solo mientras se está formando. */
export async function cancelarCirculo(
  ctx: Contexto,
  cuentaId: string,
  circuloId: string,
): Promise<'cancelado' | 'no_encontrado' | 'ya_no_se_puede'> {
  const [fila] = await ctx.db
    .select()
    .from(circulos)
    .where(and(eq(circulos.id, circuloId), eq(circulos.creadorId, cuentaId)))
    .limit(1);
  if (!fila) return 'no_encontrado';
  if (fila.estado !== 'formando') return 'ya_no_se_puede';
  await ctx.db.update(circulos).set({ estado: 'cancelado' }).where(eq(circulos.id, circuloId));
  await registrarEvento(ctx, cuentaId, 'circulo_cancelado', { circuloId });
  return 'cancelado';
}
