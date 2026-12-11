import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { VERSION_DEL_AVISO } from '@dominio';
import { codigosDeVerificacion, consentimientos, cuentas, eventos, sesiones } from './base/esquema';
import {
  CONSERVAR_CODIGOS_DIAS,
  CONSERVAR_EVENTOS_DE_CUENTAS_ELIMINADAS_DIAS,
  CONSERVAR_SESIONES_DIAS,
  limpiarVencidos,
} from './limpieza';
import { crearEntorno, correoNuevo } from './prueba/entorno';
import type { Entorno } from './prueba/entorno';

let e: Entorno;
beforeEach(async () => {
  e = await crearEntorno();
});
afterEach(async () => {
  await e.cerrar();
});

const DIA = 24 * 60 * 60 * 1000;

describe('aviso de privacidad', () => {
  it('no manda el código si no se aceptó el aviso', async () => {
    for (const aviso of [undefined, '', 'otra-version', 'true']) {
      const r = await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: correoNuevo(), avisoAceptado: aviso } });
      expect(r.estado).toBe(400);
      expect(r.json.error).toBe('aviso_requerido');
    }
    expect(e.enviador.enviados).toHaveLength(0);
    expect(await e.db.select().from(codigosDeVerificacion)).toHaveLength(0);
  });

  it('no verifica el código si no se aceptó el aviso, y no gasta el código', async () => {
    const correo = correoNuevo();
    await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo } });
    const codigo = e.enviador.enviados[0]!.codigo;
    const sin = await e.llamar('POST', '/api/auth/verificar', { cuerpo: { correo, codigo, avisoAceptado: undefined } });
    expect(sin.estado).toBe(400);
    expect(await e.db.select().from(cuentas)).toHaveLength(0);
    // El código sigue sirviendo cuando la persona sí lo acepta.
    expect((await e.llamar('POST', '/api/auth/verificar', { cuerpo: { correo, codigo } })).estado).toBe(200);
  });

  it('guarda qué versión aceptó y cuándo, una sola vez por versión', async () => {
    const correo = correoNuevo();
    const { cuenta } = await e.iniciarSesion(correo);
    let filas = await e.db.select().from(consentimientos).where(eq(consentimientos.cuentaId, cuenta.id));
    expect(filas).toHaveLength(1);
    expect(filas[0]).toMatchObject({ version: VERSION_DEL_AVISO, aceptadoEn: e.ahora() });

    e.avanzar(60_000);
    await e.iniciarSesion(correo);
    filas = await e.db.select().from(consentimientos).where(eq(consentimientos.cuentaId, cuenta.id));
    expect(filas).toHaveLength(1);

    const avisos = await e.db.select().from(eventos).where(eq(eventos.tipo, 'aviso_aceptado'));
    expect(avisos).toHaveLength(1);
  });
});

/** Hace que algo haya ocurrido hace `dias` (el reloj de las pruebas no puede viajar años: las cookies lo notan). */
const haceDias = (e: Entorno, dias: number) => new Date(e.ahora().getTime() - dias * DIA);

describe('limpieza de lo vencido', () => {
  it('borra códigos, sesiones y eventos viejos y deja lo demás', async () => {
    const eliminada = await e.iniciarSesion(correoNuevo());
    const venciada = await e.iniciarSesion(correoNuevo());
    const reciente = await e.iniciarSesion(correoNuevo());
    await e.llamar('DELETE', '/api/yo', { cookie: eliminada.cookie }); // revoca su sesión y anonimiza la cuenta

    // Se envejece lo de las dos primeras cuentas más allá de cada plazo.
    const codigosViejos = await e.db.update(codigosDeVerificacion).set({ creadoEn: haceDias(e, CONSERVAR_CODIGOS_DIAS + 1) }).where(eq(codigosDeVerificacion.usadoEn, e.ahora())).returning({ id: codigosDeVerificacion.id });
    await e.db.update(sesiones).set({ revocadaEn: haceDias(e, CONSERVAR_SESIONES_DIAS + 1) }).where(eq(sesiones.cuentaId, eliminada.cuenta.id));
    await e.db.update(sesiones).set({ expiraEn: haceDias(e, CONSERVAR_SESIONES_DIAS + 1) }).where(eq(sesiones.cuentaId, venciada.cuenta.id));
    await e.db.update(eventos).set({ creadoEn: haceDias(e, CONSERVAR_EVENTOS_DE_CUENTAS_ELIMINADAS_DIAS + 1) }).where(eq(eventos.cuentaId, eliminada.cuenta.id));
    expect(codigosViejos.length).toBe(3); // los tres se usaron en este mismo instante

    const resultado = await limpiarVencidos(e.ctx);
    expect(resultado.codigos).toBe(3);
    expect(resultado.sesiones).toBe(2); // la revocada de la cuenta eliminada y la vencida
    expect(resultado.eventos).toBeGreaterThan(0);

    // Las cuentas, los consentimientos, los eventos de las cuentas activas y la sesión vigente siguen ahí.
    expect(await e.db.select().from(cuentas)).toHaveLength(3);
    expect(await e.db.select().from(consentimientos)).toHaveLength(3);
    expect((await e.db.select().from(eventos).where(eq(eventos.cuentaId, venciada.cuenta.id))).length).toBeGreaterThan(0);
    expect((await e.db.select().from(eventos).where(eq(eventos.cuentaId, eliminada.cuenta.id))).length).toBe(0);
    expect((await e.llamar('GET', '/api/yo', { cookie: reciente.cookie })).estado).toBe(200);
  });

  it('no borra los eventos de cuentas activas, por viejos que sean', async () => {
    const { cuenta } = await e.iniciarSesion(correoNuevo());
    await e.db.update(eventos).set({ creadoEn: haceDias(e, CONSERVAR_EVENTOS_DE_CUENTAS_ELIMINADAS_DIAS + 100) });
    await limpiarVencidos(e.ctx);
    const propios = await e.db.select().from(eventos).where(eq(eventos.cuentaId, cuenta.id));
    expect(propios.length).toBeGreaterThan(0);
  });

  it('no borra sesiones ni códigos que todavía están dentro del plazo', async () => {
    await e.iniciarSesion(correoNuevo());
    e.avanzar((CONSERVAR_CODIGOS_DIAS - 1) * DIA);
    const r = await limpiarVencidos(e.ctx);
    expect(r.codigos).toBe(0);
    expect((await e.db.select().from(sesiones)).length).toBe(1);
  });
});
