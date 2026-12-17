import { Keypair } from '@stellar/stellar-sdk';
import { sql } from 'drizzle-orm';
import { afterEach, describe, expect, it } from 'vitest';
import { entregasDePrueba } from '../base/esquema';
import { leerConfig } from '../config';
import { crearEntorno, correoNuevo } from '../prueba/entorno';
import type { Entorno } from '../prueba/entorno';

let e: Entorno;
afterEach(async () => {
  await e?.cerrar();
  e = undefined as unknown as Entorno;
});

// Las llaves de prueba viven aquí; el servidor solo ve direcciones y firmas.
const llaves = new Map<string, Keypair>();
const nuevaG = () => {
  const k = Keypair.random();
  llaves.set(k.publicKey(), k);
  return k.publicKey();
};
const firmar = (k: Keypair, reto: string) => Buffer.from(k.sign(Buffer.from(reto, 'utf8'))).toString('base64');
const pedirReto = (p: { cookie: string }) => e.llamar('GET', '/api/yo/direccion/reto', { cookie: p.cookie });
const enviarDireccion = (p: { cookie: string }, direccion: string, firma: string) =>
  e.llamar('PUT', '/api/yo/direccion', { cookie: p.cookie, cuerpo: { direccion, firma } });
const CONTRATO_C = 'CBWJYOZ4VV4MEVGWMZ2O6WTSPWAWIYH2K6XOMLVVGRVRBU6BO24HEEER';

async function persona(nombre = 'Lupita') {
  const { cookie, cuenta } = await e.iniciarSesion(correoNuevo());
  await e.llamar('PATCH', '/api/yo', { cookie, cuerpo: { nombre } });
  e.avanzar(1000);
  return { cookie, id: cuenta.id as string };
}
/** Pide el reto, lo firma con la llave de esa dirección (o una cualquiera) y la registra. */
async function registrar(p: { cookie: string }, direccion: string) {
  const { reto } = (await pedirReto(p)).json;
  return enviarDireccion(p, direccion, firmar(llaves.get(direccion) ?? Keypair.random(), reto));
}
const datos = { nombre: 'Los del mercado', integrantes: 5, cuota: 600, moneda: 'pesos' };
const crear = async (p: { cookie: string }) => (await e.llamar('POST', '/api/circulos', { cookie: p.cookie, cuerpo: datos })).json.circulo;
const aRed = (p: { cookie: string }, id: string, circuloEnRed: unknown) =>
  e.llamar('POST', `/api/circulos/${id}/red`, { cookie: p.cookie, cuerpo: { circuloEnRed } });

describe('dirección pública', () => {
  it('registra una G, la muestra en la cuenta y en los participantes', async () => {
    e = await crearEntorno();
    const p = await persona();
    expect((await e.llamar('GET', '/api/yo', { cookie: p.cookie })).json.cuenta.direccion).toBeNull();
    const g = nuevaG();
    const r = await registrar(p, g);
    expect(r.estado).toBe(200);
    expect(r.json.cuenta.direccion).toBe(g);
    const c = await crear(p);
    const d = await e.llamar('GET', `/api/circulos/${c.id}`, { cookie: p.cookie });
    expect(d.json.circulo.participantes[0].direccion).toBe(g);
    expect(Object.keys(d.json.circulo.participantes[0]).sort()).toEqual(
      ['direccion', 'esOrganizador', 'esYo', 'id', 'nombre', 'unidoEn'],
    );
  });

  it('es idempotente con la misma dirección y rechaza las C (smart wallets) por ahora', async () => {
    e = await crearEntorno();
    const p = await persona();
    const g = nuevaG();
    expect((await registrar(p, g)).estado).toBe(200);
    expect((await registrar(p, g)).estado).toBe(200);
    const c = await registrar(p, CONTRATO_C);
    expect(c.estado).toBe(400);
    expect(c.json.error).toBe('direccion_de_contrato');
  });

  it.each([['texto cualquiera', 'hola'], ['G con checksum malo', 'G' + 'A'.repeat(55)], ['llave privada', Keypair.random().secret()], ['vacía', '']])(
    'rechaza %s',
    async (_n, valor) => {
      e = await crearEntorno();
      const p = await persona();
      expect((await registrar(p, valor)).estado).toBe(400);
    },
  );

  it('no deja repetir una dirección en otra cuenta', async () => {
    e = await crearEntorno();
    const a = await persona('Ana');
    const b = await persona('Beto');
    const g = nuevaG();
    await registrar(a, g);
    const r = await registrar(b, g);
    expect(r.estado).toBe(409);
    expect(r.json.error).toBe('direccion_en_uso');
  });

  it('exige sesión', async () => {
    e = await crearEntorno();
    expect((await e.llamar('PUT', '/api/yo/direccion', { cuerpo: { direccion: nuevaG(), firma: 'x' } })).estado).toBe(401);
    expect((await e.llamar('GET', '/api/yo/direccion/reto')).estado).toBe(401);
  });

  it('al eliminar la cuenta se borra la dirección', async () => {
    e = await crearEntorno();
    const p = await persona();
    const g = nuevaG();
    await registrar(p, g);
    await e.llamar('DELETE', '/api/yo', { cookie: p.cookie });
    const otra = await persona('Otra');
    expect((await registrar(otra, g)).estado).toBe(200);
  });
});

describe('prueba de propiedad de la dirección', () => {
  it('el reto tiene el formato "Órbita testnet: <nonce>" y vence en 5 min', async () => {
    e = await crearEntorno();
    const p = await persona();
    const r = (await pedirReto(p)).json;
    expect(r.reto).toMatch(/^Órbita testnet: [A-Za-z0-9_-]{32}$/);
    expect(r.expiraEn).toBe(new Date(e.ahora().getTime() + 5 * 60_000).toISOString());
  });

  it('acepta la firma válida de esa llave', async () => {
    e = await crearEntorno();
    const p = await persona();
    const k = Keypair.random();
    const { reto } = (await pedirReto(p)).json;
    const r = await enviarDireccion(p, k.publicKey(), firmar(k, reto));
    expect(r.estado).toBe(200);
    expect(r.json.cuenta.direccion).toBe(k.publicKey());
  });

  it('rechaza la firma de otra llave (registrar la G de alguien más)', async () => {
    e = await crearEntorno();
    const p = await persona();
    const víctima = Keypair.random();
    const { reto } = (await pedirReto(p)).json;
    const r = await enviarDireccion(p, víctima.publicKey(), firmar(Keypair.random(), reto));
    expect(r.estado).toBe(400);
    expect(r.json.error).toBe('firma_invalida');
    expect((await e.llamar('GET', '/api/yo', { cookie: p.cookie })).json.cuenta.direccion).toBeNull();
  });

  it('rechaza firmas mal formadas', async () => {
    e = await crearEntorno();
    const p = await persona();
    const k = Keypair.random();
    await pedirReto(p);
    expect((await enviarDireccion(p, k.publicKey(), 'no-es-base64-ni-64-bytes')).json.error).toBe('firma_invalida');
  });

  it('rechaza un reto vencido', async () => {
    e = await crearEntorno();
    const p = await persona();
    const k = Keypair.random();
    const { reto } = (await pedirReto(p)).json;
    e.avanzar(5 * 60_000 + 1000);
    const r = await enviarDireccion(p, k.publicKey(), firmar(k, reto));
    expect(r.estado).toBe(409);
    expect(r.json.error).toBe('reto_invalido');
  });

  it('rechaza un reto reutilizado', async () => {
    e = await crearEntorno();
    const p = await persona();
    const k = Keypair.random();
    const { reto } = (await pedirReto(p)).json;
    const firma = firmar(k, reto);
    expect((await enviarDireccion(p, k.publicKey(), firma)).estado).toBe(200);
    const otra = Keypair.random();
    const r = await enviarDireccion(p, otra.publicKey(), firmar(otra, reto));
    expect(r.estado).toBe(409);
    expect(r.json.error).toBe('reto_invalido');
  });

  it('un reto nuevo anula el anterior', async () => {
    e = await crearEntorno();
    const p = await persona();
    const k = Keypair.random();
    const viejo = (await pedirReto(p)).json.reto;
    await pedirReto(p);
    expect((await enviarDireccion(p, k.publicKey(), firmar(k, viejo))).json.error).toBe('firma_invalida');
  });

  it('el reto de otra cuenta no sirve', async () => {
    e = await crearEntorno();
    const a = await persona('Ana');
    const b = await persona('Beto');
    const kb = Keypair.random();
    const { reto } = (await pedirReto(a)).json;
    // Beto nunca pidió un reto: firmar el de Ana no le sirve.
    const r = await enviarDireccion(b, kb.publicKey(), firmar(kb, reto));
    expect(r.estado).toBe(409);
    expect(r.json.error).toBe('reto_invalido');
    // Y si Beto pide el suyo, firmar el texto de Ana sigue sin servir.
    await pedirReto(b);
    expect((await enviarDireccion(b, kb.publicKey(), firmar(kb, reto))).json.error).toBe('firma_invalida');
  });
});

describe('círculo en red', () => {
  async function organizadorConCirculo() {
    e = await crearEntorno();
    const p = await persona();
    const g = nuevaG();
    await registrar(p, g);
    const c = await crear(p);
    return { p, g, c };
  }
  const enContrato = (g: string, cambio: Record<string, unknown> = {}) => ({
    organizador: g,
    token: e.ctx.config.stellar.contratoPesos,
    cuota: 6_000_000_000n, // 600 pesos con 7 decimales
    integrantes: 5,
    ...cambio,
  });

  it('lo registra cuando coincide con el contrato y lo expone', async () => {
    const { p, g, c } = await organizadorConCirculo();
    expect(c.circuloEnRed).toBeNull();
    e.cadena.circulos.set(7, enContrato(g));
    const r = await aRed(p, c.id, 7);
    expect(r.estado).toBe(200);
    expect(r.json.circulo).toMatchObject({ circuloEnRed: 7, red: 'testnet' });
    const lista = await e.llamar('GET', '/api/circulos', { cookie: p.cookie });
    expect(lista.json.circulos[0]).toMatchObject({ circuloEnRed: 7, red: 'testnet' });
  });

  it('solo una vez: la segunda es 409', async () => {
    const { p, g, c } = await organizadorConCirculo();
    e.cadena.circulos.set(7, enContrato(g));
    e.cadena.circulos.set(8, enContrato(g));
    expect((await aRed(p, c.id, 7)).estado).toBe(200);
    const otra = await aRed(p, c.id, 8);
    expect(otra.estado).toBe(409);
    expect(otra.json.error).toBe('ya_registrado');
  });

  it('solo el organizador: otra persona (aunque esté dentro) recibe 404', async () => {
    const { p, g, c } = await organizadorConCirculo();
    e.cadena.circulos.set(7, enContrato(g));
    const b = await persona('Beto');
    await registrar(b, nuevaG());
    const detalle = (await e.llamar('GET', `/api/circulos/${c.id}`, { cookie: p.cookie })).json.circulo;
    await e.llamar('POST', `/api/invitaciones/${detalle.enlace.split('/c/')[1]}/entrar`, { cookie: b.cookie });
    expect((await aRed(b, c.id, 7)).estado).toBe(404);
    expect((await e.llamar('GET', `/api/circulos/${c.id}`, { cookie: p.cookie })).json.circulo.circuloEnRed).toBeNull();
  });

  it('exige sesión', async () => {
    const { c } = await organizadorConCirculo();
    expect((await e.llamar('POST', `/api/circulos/${c.id}/red`, { cuerpo: { circuloEnRed: 1 } })).estado).toBe(401);
  });

  it('pide registrar antes la dirección', async () => {
    e = await crearEntorno();
    const p = await persona();
    const c = await crear(p);
    const r = await aRed(p, c.id, 1);
    expect(r.estado).toBe(409);
    expect(r.json.error).toBe('falta_direccion');
  });

  it.each([['negativo', -1], ['decimal', 1.5], ['texto', 'uno'], ['demasiado grande', 2 ** 32]])('rechaza un id %s', async (_n, id) => {
    const { p, c } = await organizadorConCirculo();
    expect((await aRed(p, c.id, id)).estado).toBe(400);
  });

  it('rechaza si el id no existe en el contrato', async () => {
    const { p, c } = await organizadorConCirculo();
    const r = await aRed(p, c.id, 99);
    expect(r.estado).toBe(422);
    expect(r.json.error).toBe('no_existe_en_red');
  });

  it.each([
    ['organizador distinto', (g: string) => enContrato(g, { organizador: nuevaG() }), 'organizador_distinto'],
    ['cuota distinta', (g: string) => enContrato(g, { cuota: 600n }), 'datos_distintos'],
    ['cuota sin los 7 decimales', (g: string) => enContrato(g, { cuota: 600n }), 'datos_distintos'],
    ['integrantes distintos', (g: string) => enContrato(g, { integrantes: 6 }), 'datos_distintos'],
    ['otro token', (g: string) => enContrato(g, { token: CONTRATO_C }), 'token_distinto'],
  ])('rechaza con %s', async (_n, hacer, codigo) => {
    const { p, g, c } = await organizadorConCirculo();
    e.cadena.circulos.set(3, hacer(g) as never);
    const r = await aRed(p, c.id, 3);
    expect(r.estado).toBe(422);
    expect(r.json.error).toBe(codigo);
    expect((await e.llamar('GET', `/api/circulos/${c.id}`, { cookie: p.cookie })).json.circulo.circuloEnRed).toBeNull();
  });

  it('si la red no responde, 502 y no guarda nada', async () => {
    const { p, g, c } = await organizadorConCirculo();
    e.cadena.circulos.set(7, enContrato(g));
    e.cadena.estado.falla = true;
    const r = await aRed(p, c.id, 7);
    expect(r.estado).toBe(502);
    expect(r.json.error).toBe('red_no_disponible');
    e.cadena.estado.falla = false;
    expect((await aRed(p, c.id, 7)).estado).toBe(200);
  });

  it('un mismo círculo del contrato no se liga a dos círculos', async () => {
    const { p, g, c } = await organizadorConCirculo();
    e.cadena.circulos.set(7, enContrato(g));
    await aRed(p, c.id, 7);
    const c2 = await crear(p);
    const r = await aRed(p, c2.id, 7);
    expect(r.estado).toBe(409);
    expect(r.json.error).toBe('id_en_uso');
  });

  it('con círculo en red, el organizador ya no puede cambiar su dirección', async () => {
    const { p, g, c } = await organizadorConCirculo();
    e.cadena.circulos.set(7, enContrato(g));
    await aRed(p, c.id, 7);
    const r = await registrar(p, nuevaG());
    expect(r.estado).toBe(409);
    expect(r.json.error).toBe('direccion_bloqueada');
  });

  it('no registra un círculo cancelado', async () => {
    const { p, g, c } = await organizadorConCirculo();
    e.cadena.circulos.set(7, enContrato(g));
    await e.llamar('POST', `/api/circulos/${c.id}/cancelar`, { cookie: p.cookie });
    expect((await aRed(p, c.id, 7)).json.error).toBe('cancelado');
  });
});

describe('grifo de pesos de prueba', () => {
  const pedir = (p: { cookie: string }) => e.llamar('POST', '/api/pruebas/pesos', { cookie: p.cookie, cuerpo: {} });

  it('manda 10,000 PESOS a la dirección registrada', async () => {
    e = await crearEntorno();
    const p = await persona();
    const g = nuevaG();
    await registrar(p, g);
    const r = await pedir(p);
    expect(r.estado).toBe(200);
    expect(r.json).toMatchObject({ pesos: 10_000, moneda: 'PESOS', hash: 'hash1' });
    expect(e.grifo.enviados).toEqual([{ direccion: g, pesos: 10_000 }]);
  });

  it('solo una vez cada 24 h por cuenta', async () => {
    e = await crearEntorno();
    const p = await persona();
    await registrar(p, nuevaG());
    expect((await pedir(p)).estado).toBe(200);
    e.avanzar(23 * 3600_000);
    const r = await pedir(p);
    expect(r.estado).toBe(429);
    expect(r.json.error).toBe('espera');
    expect(r.json.proximaEn).toBe(new Date('2026-12-11T12:00:01Z').toISOString());
    e.avanzar(1 * 3600_000 + 5000);
    expect((await pedir(p)).estado).toBe(200);
    expect(e.grifo.enviados).toHaveLength(2);
  });

  it('el límite es por cuenta', async () => {
    e = await crearEntorno();
    const a = await persona('Ana');
    const b = await persona('Beto');
    await registrar(a, nuevaG());
    await registrar(b, nuevaG());
    expect((await pedir(a)).estado).toBe(200);
    expect((await pedir(b)).estado).toBe(200);
  });

  it('dos peticiones a la vez mandan una sola vez', async () => {
    e = await crearEntorno();
    const p = await persona();
    await registrar(p, nuevaG());
    const rs = await Promise.all([pedir(p), pedir(p)]);
    expect(rs.map((r) => r.estado).sort()).toEqual([200, 429]);
    expect(e.grifo.enviados).toHaveLength(1);
  });

  it('sin línea de confianza: 409 claro y no gasta el turno', async () => {
    e = await crearEntorno();
    const p = await persona();
    await registrar(p, nuevaG());
    e.grifo.estado.sinLinea = true;
    const r = await pedir(p);
    expect(r.estado).toBe(409);
    expect(r.json.error).toBe('sin_linea_de_confianza');
    expect(await e.db.select().from(entregasDePrueba)).toHaveLength(0);
    e.grifo.estado.sinLinea = false;
    expect((await pedir(p)).estado).toBe(200);
  });

  it('si la red falla, 502 y no gasta el turno', async () => {
    e = await crearEntorno();
    const p = await persona();
    await registrar(p, nuevaG());
    e.grifo.estado.falla = true;
    expect((await pedir(p)).estado).toBe(502);
    e.grifo.estado.falla = false;
    expect((await pedir(p)).estado).toBe(200);
  });

  it('si la transacción salió pero no se confirmó, conserva el turno y guarda el hash', async () => {
    e = await crearEntorno();
    const p = await persona();
    await registrar(p, nuevaG());
    e.grifo.estado.incierto = true;
    const r = await pedir(p);
    expect(r.estado).toBe(202);
    expect(r.json.error).toBe('sin_confirmar');
    const filas = await e.db.select().from(entregasDePrueba);
    expect(filas).toHaveLength(1);
    expect(filas[0]!.hashDeRed).toBe('incierto1');
    // No se puede pedir otra vez: habría doble entrega.
    e.grifo.estado.incierto = false;
    expect((await pedir(p)).estado).toBe(429);
    expect(e.grifo.enviados).toHaveLength(1);
  });

  it('si falla el registro del evento después de enviar, no libera el turno', async () => {
    e = await crearEntorno();
    const p = await persona();
    await registrar(p, nuevaG());
    // Se rompe la tabla de eventos para que registrarEvento falle tras el envío.
    await e.db.execute(sql`alter table eventos rename to eventos_x`);
    try {
      const r = await pedir(p);
      expect(r.estado).toBe(200);
      expect(r.json.hash).toBe('hash1');
    } finally {
      await e.db.execute(sql`alter table eventos_x rename to eventos`);
    }
    const filas = await e.db.select().from(entregasDePrueba);
    expect(filas).toHaveLength(1);
    expect(filas[0]!.hashDeRed).toBe('hash1');
    expect((await pedir(p)).estado).toBe(429);
  });

  it('no existe (404) si la config no permite el grifo', async () => {
    e = await crearEntorno({ config: { grifoPermitido: false } });
    const p = await persona();
    await registrar(p, nuevaG());
    expect((await pedir(p)).estado).toBe(404);
  });

  it('pide registrar la dirección primero', async () => {
    e = await crearEntorno();
    const p = await persona();
    const r = await pedir(p);
    expect(r.estado).toBe(409);
    expect(r.json.error).toBe('falta_direccion');
  });

  it('exige sesión', async () => {
    e = await crearEntorno();
    expect((await e.llamar('POST', '/api/pruebas/pesos', { cuerpo: {} })).estado).toBe(401);
  });

  it('no existe (404) sin llave del emisor', async () => {
    e = await crearEntorno({ grifo: null });
    const p = await persona();
    await registrar(p, nuevaG());
    expect((await pedir(p)).estado).toBe(404);
  });

  it('no existe (404) fuera de testnet', async () => {
    e = await crearEntorno({ config: { red: 'mainnet' } });
    const p = await persona();
    await registrar(p, nuevaG());
    expect((await pedir(p)).estado).toBe(404);
    expect(e.grifo.enviados).toHaveLength(0);
  });
});

describe('config del grifo', () => {
  const prod = { ENTORNO: 'produccion', SECRETO_DE_CODIGOS: 'x'.repeat(32), URL_PUBLICA: 'https://orbita.example' };
  it('en producción sin RED explícita el grifo queda apagado', () => {
    expect(leerConfig(prod as NodeJS.ProcessEnv).grifoPermitido).toBe(false);
  });
  it('en producción con RED=testnet explícita se permite; con mainnet no', () => {
    expect(leerConfig({ ...prod, RED: 'testnet' } as NodeJS.ProcessEnv).grifoPermitido).toBe(true);
    expect(leerConfig({ ...prod, RED: 'mainnet' } as NodeJS.ProcessEnv).grifoPermitido).toBe(false);
  });
  it('en desarrollo y pruebas está permitido por omisión', () => {
    expect(leerConfig({} as NodeJS.ProcessEnv).grifoPermitido).toBe(true);
  });
});
