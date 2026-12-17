// Lo que une al servidor con la red de Stellar: la dirección pública de cada
// persona, el gemelo de un círculo en el contrato y el grifo de PESOS de prueba.
// El servidor solo guarda datos públicos y no mueve dinero de nadie.

import { randomBytes } from 'node:crypto';
import { Keypair, StrKey } from '@stellar/stellar-sdk';
import { and, desc, eq, gt, isNull } from 'drizzle-orm';
import { circulos, cuentas, entregasDePrueba, retosDeDireccion } from '../base/esquema';
import { ESPERA_DEL_GRIFO_MS } from '../config';
import type { Contexto } from '../contexto';
import { registrarEvento } from '../cuentas';
import { EnvioIncierto, UNIDADES_POR_PESO, SinLineaDeConfianza } from './tipos';

const esViolacionDeUnico = (e: unknown): boolean => {
  const codigo = (x: unknown) => (x as { code?: string } | null)?.code;
  return codigo(e) === '23505' || codigo((e as { cause?: unknown } | null)?.cause) === '23505';
};

// ---------- Dirección pública ----------

export const VIGENCIA_DEL_RETO_MS = 5 * 60 * 1000;

/** El texto exacto que la persona firma: "Órbita <red>: <nonce>", en UTF-8. */
export const textoDelReto = (ctx: Contexto, nonce: string): string => `Órbita ${ctx.config.red}: ${nonce}`;

/** Un reto nuevo. Los anteriores sin usar de esa cuenta dejan de valer. */
export async function crearReto(ctx: Contexto, cuentaId: string): Promise<{ reto: string; expiraEn: Date }> {
  const ahora = ctx.ahora();
  const nonce = randomBytes(24).toString('base64url');
  const expiraEn = new Date(ahora.getTime() + VIGENCIA_DEL_RETO_MS);
  await ctx.db.transaction(async (tx) => {
    await tx
      .update(retosDeDireccion)
      .set({ usadoEn: ahora })
      .where(and(eq(retosDeDireccion.cuentaId, cuentaId), isNull(retosDeDireccion.usadoEn)));
    await tx.insert(retosDeDireccion).values({ cuentaId, nonce, creadoEn: ahora, expiraEn });
  });
  return { reto: textoDelReto(ctx, nonce), expiraEn };
}

export type ResultadoDeDireccion = 'ok' | 'invalida' | 'es_contrato' | 'reto_invalido' | 'firma_invalida' | 'en_uso' | 'bloqueada';

function firmaCorrecta(direccion: string, texto: string, firma: string): boolean {
  try {
    const bytes = Buffer.from(firma, 'base64');
    if (bytes.length !== 64) return false;
    return Keypair.fromPublicKey(direccion).verify(Buffer.from(texto, 'utf8'), bytes);
  } catch {
    return false;
  }
}

/**
 * Registra la dirección solo si la persona firma el reto vigente con esa llave.
 * Por ahora solo cuentas G: las C (smart wallets) quedan para cuando se integre Pollar.
 */
export async function registrarDireccion(
  ctx: Contexto,
  cuentaId: string,
  direccion: string,
  firma: string,
): Promise<ResultadoDeDireccion> {
  if (StrKey.isValidContract(direccion)) return 'es_contrato';
  if (!StrKey.isValidEd25519PublicKey(direccion)) return 'invalida';

  // El reto se gasta al intentarlo, haya o no firma buena: es de un solo uso.
  const ahora = ctx.ahora();
  const [reto] = await ctx.db
    .update(retosDeDireccion)
    .set({ usadoEn: ahora })
    .where(
      and(
        eq(retosDeDireccion.cuentaId, cuentaId),
        isNull(retosDeDireccion.usadoEn),
        gt(retosDeDireccion.expiraEn, ahora),
      ),
    )
    .returning({ nonce: retosDeDireccion.nonce });
  if (!reto) return 'reto_invalido';
  if (!firmaCorrecta(direccion, textoDelReto(ctx, reto.nonce), firma)) return 'firma_invalida';

  const [actual] = await ctx.db
    .select({ direccion: cuentas.direccionStellar })
    .from(cuentas)
    .where(eq(cuentas.id, cuentaId))
    .limit(1);
  if (actual?.direccion === direccion) return 'ok';

  // Si ya registró un círculo en red como organizador, su dirección es la que el
  // contrato conoce: cambiarla dejaría ese círculo sin dueño.
  const [enRed] = await ctx.db
    .select({ id: circulos.id })
    .from(circulos)
    .where(and(eq(circulos.creadorId, cuentaId), eq(circulos.red, ctx.config.red)))
    .limit(1);
  if (enRed && actual?.direccion) return 'bloqueada';

  try {
    await ctx.db.update(cuentas).set({ direccionStellar: direccion }).where(eq(cuentas.id, cuentaId));
  } catch (e) {
    if (esViolacionDeUnico(e)) return 'en_uso';
    throw e;
  }
  await registrarEvento(ctx, cuentaId, 'direccion_registrada');
  return 'ok';
}

// ---------- Círculo en red ----------

export type ResultadoDeRegistrarEnRed =
  | { ok: true }
  | {
      ok: false;
      motivo:
        | 'no_encontrado'
        | 'ya_registrado'
        | 'cancelado'
        | 'falta_direccion'
        | 'red_no_disponible'
        | 'no_existe_en_red'
        | 'token_distinto'
        | 'organizador_distinto'
        | 'datos_distintos'
        | 'id_en_uso';
    };

/** Solo el organizador y una sola vez; antes de aceptar se compara con el contrato. */
export async function registrarCirculoEnRed(
  ctx: Contexto,
  cuentaId: string,
  circuloId: string,
  idEnRed: number,
): Promise<ResultadoDeRegistrarEnRed> {
  const [fila] = await ctx.db
    .select({ circulo: circulos, direccion: cuentas.direccionStellar })
    .from(circulos)
    .innerJoin(cuentas, eq(cuentas.id, circulos.creadorId))
    .where(and(eq(circulos.id, circuloId), eq(circulos.creadorId, cuentaId)))
    .limit(1);
  if (!fila) return { ok: false, motivo: 'no_encontrado' };
  const { circulo } = fila;
  if (circulo.circuloEnRed !== null) return { ok: false, motivo: 'ya_registrado' };
  if (circulo.estado === 'cancelado') return { ok: false, motivo: 'cancelado' };
  if (!fila.direccion) return { ok: false, motivo: 'falta_direccion' };
  if (ctx.config.red !== 'testnet') return { ok: false, motivo: 'red_no_disponible' };

  let enRed;
  try {
    enRed = await ctx.cadena.leerCirculo(idEnRed);
  } catch (e) {
    console.error('No se pudo leer el contrato.', e instanceof Error ? e.name : 'desconocido');
    return { ok: false, motivo: 'red_no_disponible' };
  }
  if (!enRed) return { ok: false, motivo: 'no_existe_en_red' };
  if (enRed.token !== ctx.config.stellar.contratoPesos) return { ok: false, motivo: 'token_distinto' };
  if (enRed.organizador !== fila.direccion) return { ok: false, motivo: 'organizador_distinto' };
  // La cuota del servidor es en pesos enteros; la del contrato, con 7 decimales.
  const cuotaEsperada = BigInt(circulo.cuotaCentavos / 100) * UNIDADES_POR_PESO;
  if (enRed.cuota !== cuotaEsperada || enRed.integrantes !== circulo.totalIntegrantes) {
    return { ok: false, motivo: 'datos_distintos' };
  }

  try {
    // `circulo_en_red is null` evita que dos peticiones a la vez registren dos veces.
    const [actualizado] = await ctx.db
      .update(circulos)
      .set({ circuloEnRed: idEnRed, red: ctx.config.red })
      .where(and(eq(circulos.id, circuloId), isNull(circulos.circuloEnRed)))
      .returning({ id: circulos.id });
    if (!actualizado) return { ok: false, motivo: 'ya_registrado' };
  } catch (e) {
    if (esViolacionDeUnico(e)) return { ok: false, motivo: 'id_en_uso' };
    throw e;
  }
  await registrarEvento(ctx, cuentaId, 'circulo_en_red', { circuloId, circuloEnRed: idEnRed, red: ctx.config.red });
  return { ok: true };
}

// ---------- Grifo de PESOS de prueba ----------

export type ResultadoDelGrifo =
  | { ok: true; pesos: number; hash: string; proximaEn: Date }
  | { ok: false; motivo: 'falta_direccion' | 'espera' | 'sin_linea' | 'red_no_disponible' | 'sin_confirmar'; proximaEn?: Date | undefined };

/** El grifo existe solo en testnet y con la llave del emisor configurada. */
export const grifoDisponible = (ctx: Contexto): boolean =>
  ctx.config.red === 'testnet' && ctx.config.grifoPermitido && ctx.grifo !== null;

export async function pedirPesosDePrueba(ctx: Contexto, cuentaId: string): Promise<ResultadoDelGrifo> {
  const grifo = ctx.grifo;
  if (!grifo) throw new Error('El grifo no está disponible.');
  const ahora = ctx.ahora();
  const pesos = ctx.config.pesosDelGrifo;

  // Se reserva el turno dentro de una transacción que bloquea la cuenta: dos
  // peticiones a la vez no pasan las dos el límite de 24 h.
  type Reserva = { id: string; direccion: string } | { motivo: 'falta_direccion' } | { motivo: 'espera'; proximaEn: Date };
  const reserva = await ctx.db.transaction(async (tx): Promise<Reserva> => {
    const [cuenta] = await tx
      .select({ direccion: cuentas.direccionStellar })
      .from(cuentas)
      .where(eq(cuentas.id, cuentaId))
      .for('update')
      .limit(1);
    if (!cuenta?.direccion) return { motivo: 'falta_direccion' };
    const [ultima] = await tx
      .select({ creadaEn: entregasDePrueba.creadaEn })
      .from(entregasDePrueba)
      .where(eq(entregasDePrueba.cuentaId, cuentaId))
      .orderBy(desc(entregasDePrueba.creadaEn))
      .limit(1);
    if (ultima && ahora.getTime() - ultima.creadaEn.getTime() < ESPERA_DEL_GRIFO_MS) {
      return { motivo: 'espera', proximaEn: new Date(ultima.creadaEn.getTime() + ESPERA_DEL_GRIFO_MS) };
    }
    const [fila] = await tx
      .insert(entregasDePrueba)
      .values({ cuentaId, pesos, creadaEn: ahora })
      .returning({ id: entregasDePrueba.id });
    return { id: fila!.id, direccion: cuenta.direccion };
  });
  if (!('id' in reserva)) {
    return reserva.motivo === 'espera'
      ? { ok: false, motivo: 'espera', proximaEn: reserva.proximaEn }
      : { ok: false, motivo: 'falta_direccion' };
  }

  let hash: string;
  try {
    ({ hash } = await grifo.enviarPesos(reserva.direccion, pesos));
  } catch (e) {
    const proximaEn = new Date(ahora.getTime() + ESPERA_DEL_GRIFO_MS);
    if (e instanceof EnvioIncierto) {
      // Ya se mandó (o pudo mandarse): se conserva el turno y se guarda el hash.
      await anotarHash(ctx, reserva.id, e.hash);
      return { ok: false, motivo: 'sin_confirmar', proximaEn };
    }
    // Falló antes de mandar nada: la persona no gasta su turno del día.
    await ctx.db.delete(entregasDePrueba).where(eq(entregasDePrueba.id, reserva.id));
    if (e instanceof SinLineaDeConfianza) return { ok: false, motivo: 'sin_linea' };
    console.error('No se pudo mandar PESOS de prueba.', e instanceof Error ? e.name : 'desconocido');
    return { ok: false, motivo: 'red_no_disponible' };
  }

  // Los PESOS ya salieron: de aquí en adelante nada puede liberar el turno.
  await anotarHash(ctx, reserva.id, hash);
  try {
    await registrarEvento(ctx, cuentaId, 'grifo_pesos', { pesos, hash });
  } catch {
    console.error('No se pudo registrar el evento del grifo.');
  }
  return { ok: true, pesos, hash, proximaEn: new Date(ahora.getTime() + ESPERA_DEL_GRIFO_MS) };
}

async function anotarHash(ctx: Contexto, id: string, hash: string): Promise<void> {
  try {
    await ctx.db.update(entregasDePrueba).set({ hashDeRed: hash }).where(eq(entregasDePrueba.id, id));
  } catch {
    console.error('No se pudo guardar el hash de la entrega.');
  }
}
