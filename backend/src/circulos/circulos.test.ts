import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { crearEntorno, telefonoNuevo } from '../prueba/entorno';
import type { Entorno } from '../prueba/entorno';

let e: Entorno;
beforeEach(async () => {
  e = await crearEntorno();
});
afterEach(async () => {
  await e.cerrar();
});

/** Una persona con sesión y nombre. */
async function persona(nombre: string) {
  const tel = telefonoNuevo();
  const { cookie, cuenta } = await e.iniciarSesion(tel);
  await e.llamar('PATCH', '/api/yo', { cookie, cuerpo: { nombre } });
  e.avanzar(1000);
  return { cookie, id: cuenta.id as string, tel: `+52${tel}`, nombre };
}

const datos = { nombre: 'Los del mercado', integrantes: 5, cuota: 600, moneda: 'pesos' };

async function crear(p: { cookie: string }, sobrescribir: Record<string, unknown> = {}) {
  return e.llamar('POST', '/api/circulos', { cookie: p.cookie, cuerpo: { ...datos, ...sobrescribir } });
}

/** El código que va en el enlace de invitación. */
const codigoDe = (enlace: string) => enlace.split('/c/')[1]!;

describe('crear un círculo', () => {
  it('lo crea con quien lo creó adentro y devuelve el enlace', async () => {
    const lupita = await persona('Lupita Hernández');
    const r = await crear(lupita);
    expect(r.estado).toBe(201);
    const c = r.json.circulo;
    expect(c).toMatchObject({
      nombre: 'Los del mercado',
      moneda: 'pesos',
      cuotaSemanal: 600,
      integrantes: 5,
      entraron: 1,
      estado: 'formando',
      soyOrganizador: true,
    });
    expect(c.participantes).toHaveLength(1);
    expect(c.participantes[0]).toMatchObject({ nombre: 'Lupita Hernández', esYo: true, esOrganizador: true });
    expect(c.enlace).toMatch(/^http:\/\/127\.0\.0\.1:5174\/app\/c\/[a-z2-9]{10}$/);
  });

  it('pide el nombre antes de crear', async () => {
    const { cookie } = await e.iniciarSesion(telefonoNuevo());
    const r = await crear({ cookie });
    expect(r.estado).toBe(409);
    expect(r.json.error).toBe('falta_nombre');
  });

  it('exige sesión', async () => {
    expect((await e.llamar('POST', '/api/circulos', { cuerpo: datos })).estado).toBe(401);
  });

  it.each([
    ['menos de 5 integrantes', { integrantes: 4 }],
    ['más de 15 integrantes', { integrantes: 16 }],
    ['integrantes con decimales', { integrantes: 6.5 }],
    ['cuota en cero', { cuota: 0 }],
    ['cuota negativa', { cuota: -600 }],
    ['cuota con centavos', { cuota: 600.5 }],
    ['cuota enorme', { cuota: 10_000_000 }],
    ['nombre vacío', { nombre: '   ' }],
    ['nombre de más de 40 letras', { nombre: 'a'.repeat(41) }],
    ['moneda que no existe', { moneda: 'dolares' }],
    ['campos de más', { estado: 'completo' }],
  ])('rechaza %s', async (_nombre, cambio) => {
    const lupita = await persona('Lupita');
    expect((await crear(lupita, cambio)).estado).toBe(400);
  });

  it('el código del enlace es distinto en cada círculo', async () => {
    const lupita = await persona('Lupita');
    const a = (await crear(lupita)).json.circulo.enlace;
    const b = (await crear(lupita)).json.circulo.enlace;
    expect(a).not.toBe(b);
  });

  it('pone un tope a los círculos que una persona deja a medias', async () => {
    const lupita = await persona('Lupita');
    for (let i = 0; i < 10; i += 1) expect((await crear(lupita)).estado).toBe(201);
    const r = await crear(lupita);
    expect(r.estado).toBe(409);
    expect(r.json.error).toBe('limite');
  });
});

describe('la invitación', () => {
  it('cualquiera ve lo mínimo, sin teléfonos y con solo el primer nombre', async () => {
    const lupita = await persona('Lupita Hernández');
    const enlace = (await crear(lupita)).json.circulo.enlace as string;

    const r = await e.llamar('GET', `/api/invitaciones/${codigoDe(enlace)}`);
    expect(r.estado).toBe(200);
    expect(r.json.invitacion).toEqual({
      nombre: 'Los del mercado',
      moneda: 'pesos',
      cuotaSemanal: 600,
      integrantes: 5,
      lugaresLibres: 4,
      estado: 'formando',
      organizador: 'Lupita',
      yaEntre: null,
    });
    expect(r.texto).not.toContain(lupita.tel);
    expect(r.texto).not.toContain(lupita.id);
  });

  it('un código que no existe o está mal escrito da 404', async () => {
    expect((await e.llamar('GET', '/api/invitaciones/zzzzzzzzzz')).estado).toBe(404);
    expect((await e.llamar('GET', '/api/invitaciones/corto')).estado).toBe(404);
    expect((await e.llamar('GET', '/api/invitaciones/..%2F..%2Fyo')).estado).toBe(404);
  });

  it('si ya estoy dentro, me dice cuál círculo abrir', async () => {
    const lupita = await persona('Lupita');
    const c = (await crear(lupita)).json.circulo;
    const r = await e.llamar('GET', `/api/invitaciones/${codigoDe(c.enlace)}`, { cookie: lupita.cookie });
    expect(r.json.invitacion.yaEntre).toBe(c.id);
  });
});

describe('entrar a un círculo', () => {
  it('entra, aparece en la lista de quienes ya entraron y puede verlo', async () => {
    const lupita = await persona('Lupita');
    const beto = await persona('Beto');
    const c = (await crear(lupita)).json.circulo;

    const r = await e.llamar('POST', `/api/invitaciones/${codigoDe(c.enlace)}/entrar`, { cookie: beto.cookie });
    expect(r.estado).toBe(200);
    expect(r.json).toEqual({ id: c.id, yaEstaba: false });

    const visto = await e.llamar('GET', `/api/circulos/${c.id}`, { cookie: beto.cookie });
    expect(visto.json.circulo.entraron).toBe(2);
    expect(visto.json.circulo.soyOrganizador).toBe(false);
    expect(visto.json.circulo.participantes.map((p: any) => [p.nombre, p.esYo])).toEqual([
      ['Lupita', false],
      ['Beto', true],
    ]);
  });

  it('entrar dos veces no ocupa dos lugares', async () => {
    const lupita = await persona('Lupita');
    const beto = await persona('Beto');
    const c = (await crear(lupita)).json.circulo;
    const ruta = `/api/invitaciones/${codigoDe(c.enlace)}/entrar`;
    await e.llamar('POST', ruta, { cookie: beto.cookie });
    const otra = await e.llamar('POST', ruta, { cookie: beto.cookie });
    expect(otra.json).toEqual({ id: c.id, yaEstaba: true });
    expect((await e.llamar('GET', `/api/circulos/${c.id}`, { cookie: lupita.cookie })).json.circulo.entraron).toBe(2);
  });

  it('exige sesión y nombre', async () => {
    const lupita = await persona('Lupita');
    const ruta = `/api/invitaciones/${codigoDe((await crear(lupita)).json.circulo.enlace)}/entrar`;
    expect((await e.llamar('POST', ruta)).estado).toBe(401);
    const { cookie } = await e.iniciarSesion(telefonoNuevo());
    const r = await e.llamar('POST', ruta, { cookie });
    expect(r.estado).toBe(409);
    expect(r.json.error).toBe('falta_nombre');
  });

  it('cuando entra la última persona el círculo queda completo y ya nadie más entra', async () => {
    const lupita = await persona('Lupita');
    const c = (await crear(lupita)).json.circulo;
    const ruta = `/api/invitaciones/${codigoDe(c.enlace)}/entrar`;

    for (const nombre of ['Ana', 'Beto', 'Carmen', 'Dora']) {
      const p = await persona(nombre);
      expect((await e.llamar('POST', ruta, { cookie: p.cookie })).estado).toBe(200);
    }
    const completo = (await e.llamar('GET', `/api/circulos/${c.id}`, { cookie: lupita.cookie })).json.circulo;
    expect(completo.estado).toBe('completo');
    expect(completo.entraron).toBe(5);
    expect(completo.enlace).toBeNull();

    const tarde = await persona('Elena');
    const r = await e.llamar('POST', ruta, { cookie: tarde.cookie });
    expect(r.estado).toBe(409);
    expect(r.json.error).toBe('lleno');
  });

  it('si varias personas toman el último lugar a la vez, solo caben las que hay', async () => {
    const lupita = await persona('Lupita');
    const c = (await crear(lupita)).json.circulo;
    const ruta = `/api/invitaciones/${codigoDe(c.enlace)}/entrar`;
    for (const nombre of ['Ana', 'Beto']) await e.llamar('POST', ruta, { cookie: (await persona(nombre)).cookie });

    const aspirantes = await Promise.all(['Carmen', 'Dora', 'Elena', 'Fer', 'Gabi', 'Hugo'].map(persona));
    const resultados = await Promise.all(aspirantes.map((p) => e.llamar('POST', ruta, { cookie: p.cookie })));
    expect(resultados.filter((r) => r.estado === 200)).toHaveLength(2);
    expect(resultados.filter((r) => r.estado === 409)).toHaveLength(4);
    expect((await e.llamar('GET', `/api/circulos/${c.id}`, { cookie: lupita.cookie })).json.circulo.entraron).toBe(5);
  });
});

describe('quién puede ver qué', () => {
  it('quien no está dentro no puede ver el círculo, y recibe lo mismo que si no existiera', async () => {
    const lupita = await persona('Lupita');
    const intruso = await persona('Intruso');
    const c = (await crear(lupita)).json.circulo;

    const ajeno = await e.llamar('GET', `/api/circulos/${c.id}`, { cookie: intruso.cookie });
    const inexistente = await e.llamar('GET', '/api/circulos/00000000-0000-4000-8000-000000000000', { cookie: intruso.cookie });
    expect(ajeno.estado).toBe(404);
    expect(ajeno.json).toEqual(inexistente.json);
    expect((await e.llamar('GET', `/api/circulos/${c.id}`)).estado).toBe(401);
    expect((await e.llamar('GET', '/api/circulos/no-es-un-id', { cookie: intruso.cookie })).estado).toBe(404);
  });

  it('nadie recibe el teléfono de otra persona', async () => {
    const lupita = await persona('Lupita');
    const beto = await persona('Beto');
    const c = (await crear(lupita)).json.circulo;
    await e.llamar('POST', `/api/invitaciones/${codigoDe(c.enlace)}/entrar`, { cookie: beto.cookie });
    const r = await e.llamar('GET', `/api/circulos/${c.id}`, { cookie: beto.cookie });
    expect(r.texto).not.toContain(lupita.tel);
    expect(r.texto).not.toContain(beto.tel);
  });

  it('"mis círculos" lista solo los míos', async () => {
    const lupita = await persona('Lupita');
    const beto = await persona('Beto');
    const mio = (await crear(lupita)).json.circulo;
    await crear(beto, { nombre: 'Familia de Beto' });

    const r = await e.llamar('GET', '/api/circulos', { cookie: lupita.cookie });
    expect(r.json.circulos.map((x: any) => x.id)).toEqual([mio.id]);
    expect((await e.llamar('GET', '/api/circulos', { cookie: (await persona('Nadie')).cookie })).json.circulos).toEqual([]);
  });
});

describe('cancelar y eliminar la cuenta', () => {
  it('solo quien lo creó puede cancelarlo, y después nadie entra', async () => {
    const lupita = await persona('Lupita');
    const beto = await persona('Beto');
    const c = (await crear(lupita)).json.circulo;
    const ruta = `/api/invitaciones/${codigoDe(c.enlace)}/entrar`;
    await e.llamar('POST', ruta, { cookie: beto.cookie });

    expect((await e.llamar('POST', `/api/circulos/${c.id}/cancelar`, { cookie: beto.cookie })).estado).toBe(404);
    expect((await e.llamar('POST', `/api/circulos/${c.id}/cancelar`, { cookie: lupita.cookie })).estado).toBe(204);

    const otra = await persona('Otra');
    expect((await e.llamar('POST', ruta, { cookie: otra.cookie })).estado).toBe(410);
    expect((await e.llamar('GET', '/api/circulos', { cookie: lupita.cookie })).json.circulos).toEqual([]);
  });

  it('no se puede cancelar un círculo que ya se llenó', async () => {
    const lupita = await persona('Lupita');
    const c = (await crear(lupita)).json.circulo;
    const ruta = `/api/invitaciones/${codigoDe(c.enlace)}/entrar`;
    for (const nombre of ['Ana', 'Beto', 'Carmen', 'Dora']) await e.llamar('POST', ruta, { cookie: (await persona(nombre)).cookie });
    const r = await e.llamar('POST', `/api/circulos/${c.id}/cancelar`, { cookie: lupita.cookie });
    expect(r.estado).toBe(409);
  });

  it('al eliminar su cuenta, lo que organizaba se cancela y libera su lugar en lo demás', async () => {
    const lupita = await persona('Lupita');
    const beto = await persona('Beto');
    const deLupita = (await crear(lupita)).json.circulo;
    const deBeto = (await crear(beto, { nombre: 'De Beto' })).json.circulo;
    await e.llamar('POST', `/api/invitaciones/${codigoDe(deBeto.enlace)}/entrar`, { cookie: lupita.cookie });
    expect((await e.llamar('GET', `/api/circulos/${deBeto.id}`, { cookie: beto.cookie })).json.circulo.entraron).toBe(2);

    expect((await e.llamar('DELETE', '/api/yo', { cookie: lupita.cookie })).estado).toBe(204);

    expect((await e.llamar('GET', `/api/circulos/${deBeto.id}`, { cookie: beto.cookie })).json.circulo.entraron).toBe(1);
    const invitacion = await e.llamar('GET', `/api/invitaciones/${codigoDe(deLupita.enlace)}`);
    expect(invitacion.json.invitacion.estado).toBe('cancelado');
  });

  it('en un círculo completo, quien eliminó su cuenta aparece sin nombre y sin datos', async () => {
    const lupita = await persona('Lupita');
    const c = (await crear(lupita)).json.circulo;
    const ruta = `/api/invitaciones/${codigoDe(c.enlace)}/entrar`;
    const otras = [];
    for (const nombre of ['Ana', 'Beto', 'Carmen', 'Dora']) {
      const p = await persona(nombre);
      otras.push(p);
      await e.llamar('POST', ruta, { cookie: p.cookie });
    }
    await e.llamar('DELETE', '/api/yo', { cookie: otras[0]!.cookie });

    const r = await e.llamar('GET', `/api/circulos/${c.id}`, { cookie: lupita.cookie });
    expect(r.json.circulo.estado).toBe('completo');
    expect(r.json.circulo.participantes).toHaveLength(5);
    expect(r.json.circulo.participantes.map((p: any) => p.nombre)).toContain('Persona que eliminó su cuenta');
    expect(r.texto).not.toContain(otras[0]!.tel);
  });
});
