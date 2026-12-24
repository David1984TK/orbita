// Borra lo que ya no hace falta, según los plazos del aviso de privacidad
// (docs/aviso-de-privacidad-borrador.md, sección 7). Los plazos son propuestas
// que hay que confirmar con el abogado: cambiarlos es cambiar estas constantes.
//
// Corre con `npm run limpiar` y hay que programarlo (una vez al día basta) en
// cuanto el servidor esté desplegado. No toca cuentas, círculos ni consentimientos.

import { and, inArray, isNotNull, lt, or } from 'drizzle-orm';
import { codigosDeVerificacion, cuentas, eventos, intentosDeInvitacion, sesiones } from './base/esquema';
import type { Contexto } from './contexto';

const DIA_MS = 24 * 60 * 60 * 1000;
/** Un código sirve 5 minutos; el registro de que se pidió se conserva hasta aquí. */
export const CONSERVAR_CODIGOS_DIAS = 30;
/** Sesiones vencidas o cerradas. */
export const CONSERVAR_SESIONES_DIAS = 90;
/** Registro de eventos de cuentas que ya se eliminaron (24 meses). */
export const CONSERVAR_EVENTOS_DE_CUENTAS_ELIMINADAS_DIAS = 730;
/** Intentos de consulta o entrada por invitación: solo sirven para la ventana activa. */
export const CONSERVAR_INTENTOS_INVITACION_DIAS = 1;

export type Limpieza = { codigos: number; sesiones: number; eventos: number; intentosInvitacion: number };

export async function limpiarVencidos(ctx: Contexto): Promise<Limpieza> {
  const { db } = ctx;
  const ahora = ctx.ahora().getTime();
  const hace = (dias: number) => new Date(ahora - dias * DIA_MS);

  const codigos = await db
    .delete(codigosDeVerificacion)
    .where(lt(codigosDeVerificacion.creadoEn, hace(CONSERVAR_CODIGOS_DIAS)))
    .returning({ id: codigosDeVerificacion.id });

  const corteSesiones = hace(CONSERVAR_SESIONES_DIAS);
  const sesionesBorradas = await db
    .delete(sesiones)
    .where(or(lt(sesiones.expiraEn, corteSesiones), and(isNotNull(sesiones.revocadaEn), lt(sesiones.revocadaEn, corteSesiones))))
    .returning({ id: sesiones.id });

  const eventosBorrados = await db
    .delete(eventos)
    .where(
      and(
        lt(eventos.creadoEn, hace(CONSERVAR_EVENTOS_DE_CUENTAS_ELIMINADAS_DIAS)),
        inArray(eventos.cuentaId, db.select({ id: cuentas.id }).from(cuentas).where(isNotNull(cuentas.eliminadaEn))),
      ),
    )
    .returning({ id: eventos.id });

  const intentosBorrados = await db
    .delete(intentosDeInvitacion)
    .where(lt(intentosDeInvitacion.creadoEn, hace(CONSERVAR_INTENTOS_INVITACION_DIAS)))
    .returning({ id: intentosDeInvitacion.id });

  return {
    codigos: codigos.length,
    sesiones: sesionesBorradas.length,
    eventos: eventosBorrados.length,
    intentosInvitacion: intentosBorrados.length,
  };
}
