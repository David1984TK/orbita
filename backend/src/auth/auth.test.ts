import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { codigosDeVerificacion, sesiones } from '../base/esquema';
import { SinProveedorDeCodigos } from './enviador';
import { crearEntorno, ORIGEN, correoNuevo } from '../prueba/entorno';
import type { Entorno } from '../prueba/entorno';

let e: Entorno;
beforeEach(async () => {
  e = await crearEntorno();
});
afterEach(async () => {
  await e.cerrar();
});

describe('pedir el código', () => {
  it('manda el código y solo guarda su firma, nunca el código', async () => {
    const tel = correoNuevo();
    const r = await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: tel } });
    expect(r.estado).toBe(204);
    expect(e.enviador.enviados).toHaveLength(1);
    expect(e.enviador.enviados[0]?.correo).toBe(tel);

    const [fila] = await e.db.select().from(codigosDeVerificacion);
    expect(fila?.codigoHash).not.toContain(e.enviador.enviados[0]!.codigo);
    expect(fila?.codigoHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('acepta el correo como lo escribe la gente y lo guarda normalizado', async () => {
    const r = await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: '  Ana.Reyes@Ejemplo.TEST ' } });
    expect(r.estado).toBe(204);
    expect(e.enviador.enviados[0]?.correo).toBe('ana.reyes@ejemplo.test');
  });

  it('rechaza lo que no es un correo, incluso varios a la vez', async () => {
    for (const malo of ['55123', 'ana@', 'ana@ejemplo', 'ana@ejemplo.test,otra@ejemplo.test', 'ana@ejemplo.test\r\nbcc:otra@ejemplo.test', 'a'.repeat(400) + '@ejemplo.test']) {
      const r = await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: malo } });
      expect(r.estado).toBe(400);
    }
    expect(e.enviador.enviados).toHaveLength(0);
  });

  it('mayúsculas y espacios no crean otra cuenta', async () => {
    const correo = correoNuevo();
    const primera = await e.iniciarSesion(correo);
    e.avanzar(60_000);
    const segunda = await e.iniciarSesion(`  ${correo.toUpperCase()} `);
    expect(segunda.esNueva).toBe(false);
    expect(segunda.cuenta.id).toBe(primera.cuenta.id);
  });

  it('hace esperar 45 segundos entre un código y otro', async () => {
    const tel = correoNuevo();
    await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: tel } });
    const r = await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: tel } });
    expect(r.estado).toBe(429);
    expect(r.json.error).toBe('espera');
    expect(r.json.segundos).toBe(45);

    e.avanzar(46_000);
    expect((await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: tel } })).estado).toBe(204);
  });

  it('limita a 5 códigos por hora a un mismo correo', async () => {
    const tel = correoNuevo();
    for (let i = 0; i < 5; i += 1) {
      expect((await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: tel }, ip: `9.9.9.${i}` })).estado).toBe(204);
      e.avanzar(46_000);
    }
    const sexto = await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: tel }, ip: '9.9.9.9' });
    expect(sexto.estado).toBe(429);
    expect(sexto.json.error).toBe('limite');

    e.avanzar(60 * 60 * 1000);
    expect((await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: tel }, ip: '9.9.9.9' })).estado).toBe(204);
  });

  it('limita a 20 códigos por hora desde un mismo origen', async () => {
    for (let i = 0; i < 20; i += 1) {
      expect((await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: correoNuevo() }, ip: '8.8.8.8' })).estado).toBe(204);
    }
    const r = await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: correoNuevo() }, ip: '8.8.8.8' });
    expect(r.estado).toBe(429);
    expect((await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: correoNuevo() }, ip: '7.7.7.7' })).estado).toBe(204);
  });

  it('responde 503 si no hay proveedor y no gasta la espera de la persona', async () => {
    await e.cerrar();
    e = await crearEntorno({
      enviador: {
        async enviarCodigo() {
          throw new SinProveedorDeCodigos();
        },
      },
    });
    const tel = correoNuevo();
    const r = await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: tel } });
    expect(r.estado).toBe(503);
    expect(r.json.error).toBe('sin_proveedor');
    expect(await e.db.select().from(codigosDeVerificacion)).toHaveLength(0);
  });
});

describe('verificar el código y abrir sesión', () => {
  it('crea la cuenta la primera vez y deja entrar con la cookie', async () => {
    const tel = correoNuevo();
    const { cookie, cuenta, esNueva } = await e.iniciarSesion(tel);
    expect(esNueva).toBe(true);
    expect(cuenta.correo).toBe(tel);
    expect(cuenta.nombre).toBeNull();

    const yo = await e.llamar('GET', '/api/yo', { cookie });
    expect(yo.estado).toBe(200);
    expect(yo.json.cuenta.id).toBe(cuenta.id);
  });

  it('la segunda vez entra a la misma cuenta', async () => {
    const tel = correoNuevo();
    const primera = await e.iniciarSesion(tel);
    e.avanzar(60_000);
    const segunda = await e.iniciarSesion(tel);
    expect(segunda.esNueva).toBe(false);
    expect(segunda.cuenta.id).toBe(primera.cuenta.id);
  });

  it('la cookie es HttpOnly y SameSite=Lax, y la base solo guarda el hash del token', async () => {
    const tel = correoNuevo();
    await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: tel } });
    const r = await e.llamar('POST', '/api/auth/verificar', {
      cuerpo: { correo: tel, codigo: e.enviador.enviados[0]!.codigo },
    });
    const cookie = r.cabeceras.get('set-cookie') ?? '';
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    const token = cookie.split(';')[0]!.split('=')[1]!;
    const [fila] = await e.db.select().from(sesiones);
    expect(fila?.tokenHash).not.toBe(token);
    expect(fila?.tokenHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('un código equivocado no entra, y no dice si el correo tenía cuenta', async () => {
    const existente = correoNuevo();
    await e.iniciarSesion(existente);
    e.avanzar(60_000);
    const nuevo = correoNuevo();

    await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: existente } });
    await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: nuevo } });
    const a = await e.llamar('POST', '/api/auth/verificar', { cuerpo: { correo: existente, codigo: '000000' } });
    const b = await e.llamar('POST', '/api/auth/verificar', { cuerpo: { correo: nuevo, codigo: '000000' } });
    expect(a.estado).toBe(401);
    expect(a.json).toEqual(b.json);
  });

  it('agota los intentos: tras 5 fallos ni el código correcto sirve', async () => {
    const tel = correoNuevo();
    await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: tel } });
    const bueno = e.enviador.enviados[0]!.codigo;
    const malo = bueno === '111111' ? '222222' : '111111';
    for (let i = 0; i < 5; i += 1) {
      expect((await e.llamar('POST', '/api/auth/verificar', { cuerpo: { correo: tel, codigo: malo } })).estado).toBe(401);
    }
    expect((await e.llamar('POST', '/api/auth/verificar', { cuerpo: { correo: tel, codigo: bueno } })).estado).toBe(401);
  });

  it('el código caduca a los 5 minutos', async () => {
    const tel = correoNuevo();
    await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: tel } });
    const codigo = e.enviador.enviados[0]!.codigo;
    e.avanzar(5 * 60 * 1000 + 1000);
    expect((await e.llamar('POST', '/api/auth/verificar', { cuerpo: { correo: tel, codigo } })).estado).toBe(401);
  });

  it('un código sirve una sola vez', async () => {
    const tel = correoNuevo();
    await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: tel } });
    const codigo = e.enviador.enviados[0]!.codigo;
    expect((await e.llamar('POST', '/api/auth/verificar', { cuerpo: { correo: tel, codigo } })).estado).toBe(200);
    expect((await e.llamar('POST', '/api/auth/verificar', { cuerpo: { correo: tel, codigo } })).estado).toBe(401);
  });

  it('dos verificaciones correctas al mismo tiempo: solo una pasa', async () => {
    const tel = correoNuevo();
    await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: tel } });
    const codigo = e.enviador.enviados[0]!.codigo;
    const resultados = await Promise.all([
      e.llamar('POST', '/api/auth/verificar', { cuerpo: { correo: tel, codigo } }),
      e.llamar('POST', '/api/auth/verificar', { cuerpo: { correo: tel, codigo } }),
    ]);
    expect(resultados.map((r) => r.estado).sort()).toEqual([200, 401]);
  });

  it('pedir un código nuevo deja sin efecto el anterior', async () => {
    const tel = correoNuevo();
    await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: tel } });
    e.avanzar(46_000);
    await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: tel } });
    const [viejo, nuevo] = e.enviador.enviados;
    if (viejo!.codigo !== nuevo!.codigo) {
      expect((await e.llamar('POST', '/api/auth/verificar', { cuerpo: { correo: tel, codigo: viejo!.codigo } })).estado).toBe(401);
    }
    expect((await e.llamar('POST', '/api/auth/verificar', { cuerpo: { correo: tel, codigo: nuevo!.codigo } })).estado).toBe(200);
  });
});

describe('la sesión', () => {
  it('sin cookie no hay acceso', async () => {
    expect((await e.llamar('GET', '/api/yo')).estado).toBe(401);
    expect((await e.llamar('GET', '/api/circulos')).estado).toBe(401);
  });

  it('una cookie inventada no entra', async () => {
    expect((await e.llamar('GET', '/api/yo', { cookie: 'orbita_sesion=inventado' })).estado).toBe(401);
  });

  it('salir la revoca en el servidor: la cookie vieja ya no sirve', async () => {
    const { cookie } = await e.iniciarSesion(correoNuevo());
    expect((await e.llamar('POST', '/api/auth/salir', { cookie })).estado).toBe(204);
    expect((await e.llamar('GET', '/api/yo', { cookie })).estado).toBe(401);
  });

  it('caduca a los 30 días y se renueva si se usa', async () => {
    const { cookie } = await e.iniciarSesion(correoNuevo());
    e.avanzar(20 * 24 * 60 * 60 * 1000);
    const uso = await e.llamar('GET', '/api/yo', { cookie });
    expect(uso.estado).toBe(200);
    expect(uso.cabeceras.get('set-cookie')).toMatch(/orbita_sesion=/); // renovada

    e.avanzar(25 * 24 * 60 * 60 * 1000); // 45 días desde el inicio, 25 desde la renovación
    expect((await e.llamar('GET', '/api/yo', { cookie })).estado).toBe(200);

    e.avanzar(31 * 24 * 60 * 60 * 1000);
    expect((await e.llamar('GET', '/api/yo', { cookie })).estado).toBe(401);
  });
});

describe('quién puede llamar', () => {
  it('rechaza lo que cambia algo si no viene de nuestro sitio', async () => {
    const tel = correoNuevo();
    const sinOrigen = await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: tel }, origen: null });
    expect(sinOrigen.estado).toBe(403);
    const otro = await e.llamar('POST', '/api/auth/codigo', { cuerpo: { correo: tel }, origen: 'https://malo.example' });
    expect(otro.estado).toBe(403);
    expect(e.enviador.enviados).toHaveLength(0);
  });

  it('rechaza cuerpos que no son JSON', async () => {
    const r = await e.app.request('/api/auth/codigo', {
      method: 'POST',
      headers: { origin: ORIGEN, 'content-type': 'text/plain' },
      body: '{"correo":"ana@ejemplo.test"}',
    });
    expect(r.status).toBe(415);
  });

  it('nada de la API se guarda en caché', async () => {
    const r = await e.llamar('GET', '/api/yo');
    expect(r.cabeceras.get('cache-control')).toBe('no-store');
  });
});

describe('mi cuenta', () => {
  it('guarda mi nombre y mis avisos', async () => {
    const { cookie } = await e.iniciarSesion(correoNuevo());
    const r = await e.llamar('PATCH', '/api/yo', { cookie, cuerpo: { nombre: '  Marisol Reyes ', avisos: { cercaMiTurno: false } } });
    expect(r.estado).toBe(200);
    expect(r.json.cuenta.nombre).toBe('Marisol Reyes');
    expect(r.json.cuenta.avisos).toEqual({ recordatorioAporte: true, cercaMiTurno: false, atrasoDelGrupo: true });
    expect((await e.llamar('GET', '/api/yo', { cookie })).json.cuenta.nombre).toBe('Marisol Reyes');
  });

  it('rechaza nombres vacíos o muy largos y campos que no existen', async () => {
    const { cookie } = await e.iniciarSesion(correoNuevo());
    for (const cuerpo of [{ nombre: '   ' }, { nombre: 'a'.repeat(41) }, { correo: 'otra@ejemplo.test' }, { admin: true }]) {
      expect((await e.llamar('PATCH', '/api/yo', { cookie, cuerpo })).estado).toBe(400);
    }
  });

  it('eliminar la cuenta borra correo y nombre y cierra la sesión', async () => {
    const tel = correoNuevo();
    const { cookie, cuenta } = await e.iniciarSesion(tel);
    await e.llamar('PATCH', '/api/yo', { cookie, cuerpo: { nombre: 'Marisol' } });
    expect((await e.llamar('DELETE', '/api/yo', { cookie })).estado).toBe(204);
    expect((await e.llamar('GET', '/api/yo', { cookie })).estado).toBe(401);

    const { cuentas } = await import('../base/esquema');
    const [fila] = await e.db.select().from(cuentas).where(eq(cuentas.id, cuenta.id));
    expect(fila?.correo).toBeNull();
    expect(fila?.nombre).toBeNull();
    expect(fila?.eliminadaEn).not.toBeNull();

    // El mismo correo puede registrarse otra vez, como cuenta nueva.
    e.avanzar(60_000);
    const otra = await e.iniciarSesion(tel);
    expect(otra.esNueva).toBe(true);
    expect(otra.cuenta.id).not.toBe(cuenta.id);
  });
});
