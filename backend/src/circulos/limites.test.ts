import { afterEach, describe, expect, it } from 'vitest';
import { intentosDeInvitacion } from '../base/esquema';
import { leerConfig } from '../config';
import { CONSERVAR_INTENTOS_INVITACION_DIAS, limpiarVencidos } from '../limpieza';
import { crearEntorno, correoNuevo } from '../prueba/entorno';
import type { Entorno } from '../prueba/entorno';

let e: Entorno | null = null;
afterEach(async () => {
  if (e) await e.cerrar();
  e = null;
});

const datosCirculo = { nombre: 'Grupo del barrio', integrantes: 5, cuota: 500, moneda: 'pesos' };
const codigoDe = (enlace: string) => enlace.split('/c/')[1]!;

async function personaConNombre(entorno: Entorno, nombre: string, ip = '10.0.0.1') {
  const { cookie, cuenta } = await entorno.iniciarSesion(correoNuevo(), ip);
  await entorno.llamar('PATCH', '/api/yo', { cookie, cuerpo: { nombre }, ip });
  entorno.avanzar(1000);
  return { cookie, id: cuenta.id as string };
}

describe('límites en consulta y entrada de invitaciones', () => {
  it('permite abrir una invitación varias veces sin bloquear el uso normal y nunca guarda la IP en claro', async () => {
    e = await crearEntorno();
    const organizadora = await personaConNombre(e, 'Lupita');
    const c = (await e.llamar('POST', '/api/circulos', { cookie: organizadora.cookie, cuerpo: datosCirculo })).json.circulo;
    const codigo = codigoDe(c.enlace);
    const ipCliente = '203.0.113.42';

    for (let i = 0; i < 6; i += 1) {
      const r = await e.llamar('GET', `/api/invitaciones/${codigo}`, { ip: ipCliente });
      expect(r.estado).toBe(200);
    }

    const filas = await e.db.select().from(intentosDeInvitacion);
    expect(filas).toHaveLength(6);
    for (const fila of filas) {
      expect(fila.sujeto).not.toContain(ipCliente);
      expect(fila.sujeto).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it('limita GET /api/invitaciones/:codigo por IP con 429 y se reinicia al pasar la ventana', async () => {
    e = await crearEntorno({
      config: { limitesDeInvitacion: { ventanaMs: 60_000, consultasPorIp: 4, entradasPorCuenta: 3 } },
    });
    const organizadora = await personaConNombre(e, 'Lupita');
    const c = (await e.llamar('POST', '/api/circulos', { cookie: organizadora.cookie, cuerpo: datosCirculo })).json.circulo;
    const codigo = codigoDe(c.enlace);

    for (let i = 0; i < 4; i += 1) {
      expect((await e.llamar('GET', `/api/invitaciones/zzzzzzzzzz`, { ip: '198.51.100.10' })).estado).toBe(404);
    }
    const bloqueada = await e.llamar('GET', `/api/invitaciones/${codigo}`, { ip: '198.51.100.10' });
    expect(bloqueada.estado).toBe(429);
    expect(bloqueada.json).toEqual({
      error: 'limite',
      mensaje: 'Consultaste varias invitaciones seguidas. Intenta de nuevo en un rato.',
    });

    // Otra IP no queda bloqueada.
    expect((await e.llamar('GET', `/api/invitaciones/${codigo}`, { ip: '198.51.100.99' })).estado).toBe(200);

    // Al avanzar más allá de la ventana, el límite se reinicia y borra intentos vencidos.
    e.avanzar(60_001);
    expect((await e.llamar('GET', `/api/invitaciones/${codigo}`, { ip: '198.51.100.10' })).estado).toBe(200);
  });

  it('limita POST /api/invitaciones/:codigo/entrar por cuenta con 429 y se reinicia tras la ventana', async () => {
    e = await crearEntorno({
      config: { limitesDeInvitacion: { ventanaMs: 60_000, consultasPorIp: 10, entradasPorCuenta: 3 } },
    });
    const organizadora = await personaConNombre(e, 'Lupita');
    const tanteador = await personaConNombre(e, 'Beto');
    const invitadaReal = await personaConNombre(e, 'Carmen');
    const c = (await e.llamar('POST', '/api/circulos', { cookie: organizadora.cookie, cuerpo: datosCirculo })).json.circulo;
    const codigo = codigoDe(c.enlace);

    for (let i = 0; i < 3; i += 1) {
      expect((await e.llamar('POST', '/api/invitaciones/zzzzzzzzzz/entrar', { cookie: tanteador.cookie, ip: `10.1.0.${i}` })).estado).toBe(404);
    }
    const bloqueado = await e.llamar('POST', `/api/invitaciones/${codigo}/entrar`, { cookie: tanteador.cookie, ip: '10.1.0.99' });
    expect(bloqueado.estado).toBe(429);
    expect(bloqueado.json).toEqual({
      error: 'limite',
      mensaje: 'Intentaste entrar a varios círculos seguidos. Intenta de nuevo en un rato.',
    });

    // Otra cuenta sigue pudiendo entrar normalmente, y sin sesión responde 401.
    expect((await e.llamar('POST', `/api/invitaciones/${codigo}/entrar`)).estado).toBe(401);
    expect((await e.llamar('POST', `/api/invitaciones/${codigo}/entrar`, { cookie: invitadaReal.cookie })).estado).toBe(200);

    // Pasada la ventana, la cuenta bloqueada recupera su cupo y puede entrar.
    e.avanzar(60_001);
    expect((await e.llamar('POST', `/api/invitaciones/${codigo}/entrar`, { cookie: tanteador.cookie })).estado).toBe(200);
  });

  it('lee límites configurables de variables de entorno y limpiarVencidos borra registros viejos', async () => {
    const cfg = leerConfig({
      ENTORNO: 'prueba',
      LIMITE_INVITACION_VENTANA_S: '120',
      LIMITE_INVITACION_CONSULTAS_IP: '15',
      LIMITE_INVITACION_ENTRADAS_CUENTA: '4',
    } as NodeJS.ProcessEnv);
    expect(cfg.limitesDeInvitacion).toEqual({ ventanaMs: 120_000, consultasPorIp: 15, entradasPorCuenta: 4 });

    e = await crearEntorno();
    await e.llamar('GET', '/api/invitaciones/zzzzzzzzzz', { ip: '198.51.100.77' });
    e.avanzar((CONSERVAR_INTENTOS_INVITACION_DIAS + 1) * 24 * 60 * 60 * 1000);
    const limpieza = await limpiarVencidos(e.ctx);
    expect(limpieza.intentosInvitacion).toBe(1);
    expect(await e.db.select().from(intentosDeInvitacion)).toHaveLength(0);
  });
});
