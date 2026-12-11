// Las rutas de la API. Las reglas de seguridad están en docs/plan-backend.md.

import { Hono } from 'hono';
import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { z } from 'zod';
import { esCorreoValido, normalizarCodigo, normalizarCorreo, LARGO_CODIGO, VERSION_DEL_AVISO } from '@dominio';
import { consumirCodigo, pedirCodigo } from './auth/codigos';
import { SinProveedorDeCodigos } from './auth/enviador';
import { abrirSesion, buscarSesion, cerrarSesion } from './auth/sesiones';
import type { Contexto } from './contexto';
import type { Cuenta, ErrorDeApi, RespuestaDeEntrar, RespuestaDeVerificar } from './contrato';
import {
  actualizarPerfil,
  cuentaDeCorreoVerificado,
  eliminarCuenta,
  obtenerCuenta,
  registrarConsentimiento,
  registrarEvento,
} from './cuentas';
import {
  cancelarCirculo,
  crearCirculo,
  detalleDeCirculo,
  entrarAlCirculo,
  misCirculos,
  vistaDeInvitacion,
} from './circulos/servicio';

type Entorno = { Variables: { cuenta: Cuenta | null; token: string | null } };
type Contx = Context<Entorno>;

const error = (codigo: string, mensaje: string, extra: Partial<ErrorDeApi> = {}): ErrorDeApi => ({
  error: codigo,
  mensaje,
  ...extra,
});

// `avisoAceptado` es la versión del aviso de privacidad que la persona aceptó en
// la pantalla. Sin ella no se manda ni se verifica nada: no se recaba un correo
// sin que se haya puesto a disposición el aviso.
const esquemaDeCorreo = z.object({ correo: z.string().max(320), avisoAceptado: z.string().max(60).optional() });
const esquemaDeVerificar = z.object({
  correo: z.string().max(320),
  codigo: z.string().max(20),
  avisoAceptado: z.string().max(60).optional(),
});
const esquemaDePerfil = z
  .object({
    nombre: z.string().trim().min(1).max(40),
    avisos: z
      .object({
        recordatorioAporte: z.boolean(),
        cercaMiTurno: z.boolean(),
        atrasoDelGrupo: z.boolean(),
      })
      .partial()
      .strict(),
  })
  .partial()
  .strict();
const esquemaDeCirculo = z
  .object({
    nombre: z.string().max(100),
    integrantes: z.number(),
    cuota: z.number(),
    moneda: z.literal('pesos'),
  })
  .strict();
const esquemaDeId = z.uuid();
const CODIGO_DE_CIRCULO = /^[a-z2-9]{10}$/;

async function cuerpoJson(c: Contx): Promise<unknown> {
  try {
    return await c.req.json();
  } catch {
    return null;
  }
}

const avisoRequerido = (c: Contx) =>
  c.json(error('aviso_requerido', 'Para continuar acepta el aviso de privacidad.'), 400);
const peticionInvalida = (c: Contx, mensaje = 'La petición no es válida.') =>
  c.json(error('peticion_invalida', mensaje), 400);
const noAutenticado = (c: Contx) => c.json(error('no_autenticado', 'Entra con tu correo para continuar.'), 401);
const noEncontrado = (c: Contx) => c.json(error('no_encontrado', 'No encontramos lo que buscas.'), 404);

function ipDe(c: Contx): string {
  return c.req.header('x-real-ip') ?? c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
}

export function crearApp(ctx: Contexto) {
  const app = new Hono<Entorno>();
  const enProduccion = ctx.config.entorno === 'produccion';
  const nombreDeCookie = enProduccion ? '__Host-orbita_sesion' : 'orbita_sesion';

  const ponerCookie = (c: Contx, token: string, expira: Date) =>
    setCookie(c, nombreDeCookie, token, {
      httpOnly: true,
      secure: enProduccion,
      sameSite: 'Lax',
      path: '/',
      expires: expira,
    });
  const quitarCookie = (c: Contx) => deleteCookie(c, nombreDeCookie, { path: '/', secure: enProduccion });

  // Nada de la API se guarda en caché: son datos de una persona.
  app.use('/api/*', async (c, next) => {
    await next();
    c.header('Cache-Control', 'no-store');
    c.header('X-Content-Type-Options', 'nosniff');
  });

  // La cookie viaja sola, así que lo que cambia algo debe venir de nuestro sitio
  // y en JSON (SameSite=Lax ya la retiene en peticiones de otros sitios).
  app.use('/api/*', async (c, next) => {
    const metodo = c.req.method;
    if (metodo !== 'GET' && metodo !== 'HEAD' && metodo !== 'OPTIONS') {
      const origen = c.req.header('origin');
      if (!origen || !ctx.config.origenesPermitidos.includes(origen)) {
        return c.json(error('origen_no_permitido', 'Esta petición no viene de Órbita.'), 403);
      }
      const tipo = c.req.header('content-type');
      if (tipo && !tipo.toLowerCase().startsWith('application/json')) {
        return c.json(error('tipo_no_permitido', 'La petición debe ser JSON.'), 415);
      }
    }
    await next();
  });

  // Quién es la persona, si trae una sesión vigente.
  app.use('/api/*', async (c, next) => {
    const token = getCookie(c, nombreDeCookie) ?? null;
    c.set('token', token);
    c.set('cuenta', null);
    if (token) {
      const sesion = await buscarSesion(ctx, token);
      const cuenta = sesion ? await obtenerCuenta(ctx, sesion.cuentaId) : null;
      if (sesion && cuenta) {
        c.set('cuenta', cuenta);
        if (sesion.renovadaHasta) ponerCookie(c, token, sesion.renovadaHasta);
      } else {
        quitarCookie(c);
      }
    }
    await next();
  });

  // ---------- Entrar ----------

  app.post('/api/auth/codigo', async (c) => {
    const cuerpo = esquemaDeCorreo.safeParse(await cuerpoJson(c));
    if (!cuerpo.success) return peticionInvalida(c);
    if (cuerpo.data.avisoAceptado !== VERSION_DEL_AVISO) return avisoRequerido(c);
    if (!esCorreoValido(cuerpo.data.correo)) return peticionInvalida(c, 'Escribe un correo válido.');

    try {
      const resultado = await pedirCodigo(ctx, { correo: normalizarCorreo(cuerpo.data.correo), ip: ipDe(c) });
      if (resultado.tipo === 'espera') {
        return c.json(
          error('espera', `Puedes pedir otro código en ${resultado.segundos} segundos.`, { segundos: resultado.segundos }),
          429,
        );
      }
      if (resultado.tipo === 'limite') {
        return c.json(error('limite', 'Pediste varios códigos. Intenta de nuevo en un rato.'), 429);
      }
      return c.body(null, 204);
    } catch (e) {
      if (e instanceof SinProveedorDeCodigos) {
        return c.json(error('sin_proveedor', 'Por ahora no podemos mandar códigos. Intenta más tarde.'), 503);
      }
      console.error('No se pudo mandar el código.', e instanceof Error ? e.message : e);
      return c.json(error('no_se_pudo_enviar', 'No pudimos mandar el código. Intenta de nuevo.'), 502);
    }
  });

  app.post('/api/auth/verificar', async (c) => {
    const cuerpo = esquemaDeVerificar.safeParse(await cuerpoJson(c));
    if (!cuerpo.success) return peticionInvalida(c);
    if (cuerpo.data.avisoAceptado !== VERSION_DEL_AVISO) return avisoRequerido(c);
    const codigo = normalizarCodigo(cuerpo.data.codigo);
    const incorrecto = () =>
      c.json(error('codigo_incorrecto', 'El código no es correcto o ya venció. Pide uno nuevo.'), 401);
    if (!esCorreoValido(cuerpo.data.correo) || codigo.length !== LARGO_CODIGO) return incorrecto();

    const correo = normalizarCorreo(cuerpo.data.correo);
    if (!(await consumirCodigo(ctx, { correo, codigo }))) return incorrecto();

    const { cuentaId, esNueva } = await cuentaDeCorreoVerificado(ctx, correo);
    await registrarConsentimiento(ctx, cuentaId, VERSION_DEL_AVISO);
    // Si ya traía una sesión, se cierra: no se reutiliza al cambiar de identidad.
    const anterior = c.get('token');
    if (anterior) await cerrarSesion(ctx, anterior);
    const { token, expiraEn } = await abrirSesion(ctx, cuentaId, c.req.header('user-agent') ?? null);
    ponerCookie(c, token, expiraEn);
    await registrarEvento(ctx, cuentaId, 'sesion_iniciada');

    const cuenta = await obtenerCuenta(ctx, cuentaId);
    if (!cuenta) throw new Error('No se pudo leer la cuenta recién abierta.');
    const respuesta: RespuestaDeVerificar = { cuenta, esNueva };
    return c.json(respuesta);
  });

  app.post('/api/auth/salir', async (c) => {
    const token = c.get('token');
    if (token) await cerrarSesion(ctx, token);
    quitarCookie(c);
    return c.body(null, 204);
  });

  // ---------- Mi cuenta ----------

  app.get('/api/yo', (c) => {
    const cuenta = c.get('cuenta');
    return cuenta ? c.json({ cuenta }) : noAutenticado(c);
  });

  app.patch('/api/yo', async (c) => {
    const actual = c.get('cuenta');
    if (!actual) return noAutenticado(c);
    const cuerpo = esquemaDePerfil.safeParse(await cuerpoJson(c));
    if (!cuerpo.success) return peticionInvalida(c, 'Revisa tu nombre: de 1 a 40 letras.');
    await actualizarPerfil(ctx, actual.id, cuerpo.data);
    return c.json({ cuenta: await obtenerCuenta(ctx, actual.id) });
  });

  app.delete('/api/yo', async (c) => {
    const actual = c.get('cuenta');
    if (!actual) return noAutenticado(c);
    await eliminarCuenta(ctx, actual.id);
    quitarCookie(c);
    return c.body(null, 204);
  });

  // ---------- Círculos ----------

  app.get('/api/circulos', async (c) => {
    const cuenta = c.get('cuenta');
    if (!cuenta) return noAutenticado(c);
    return c.json({ circulos: await misCirculos(ctx, cuenta.id) });
  });

  app.post('/api/circulos', async (c) => {
    const cuenta = c.get('cuenta');
    if (!cuenta) return noAutenticado(c);
    const cuerpo = esquemaDeCirculo.safeParse(await cuerpoJson(c));
    if (!cuerpo.success) return peticionInvalida(c);

    const resultado = await crearCirculo(ctx, cuenta, cuerpo.data);
    if (!resultado.ok) {
      if (resultado.motivo === 'falta_nombre') {
        return c.json(error('falta_nombre', 'Antes de crear un círculo, escribe tu nombre.'), 409);
      }
      if (resultado.motivo === 'limite') {
        return c.json(error('limite', 'Ya tienes varios círculos llenándose. Termina o cancela alguno primero.'), 409);
      }
      return c.json({ ...error('invalido', 'Revisa los datos de tu círculo.'), errores: resultado.errores }, 400);
    }
    return c.json({ circulo: await detalleDeCirculo(ctx, cuenta.id, resultado.id) }, 201);
  });

  app.get('/api/circulos/:id', async (c) => {
    const cuenta = c.get('cuenta');
    if (!cuenta) return noAutenticado(c);
    const id = esquemaDeId.safeParse(c.req.param('id'));
    if (!id.success) return noEncontrado(c);
    // Quien no está dentro recibe lo mismo que si no existiera.
    const circulo = await detalleDeCirculo(ctx, cuenta.id, id.data);
    return circulo ? c.json({ circulo }) : noEncontrado(c);
  });

  app.post('/api/circulos/:id/cancelar', async (c) => {
    const cuenta = c.get('cuenta');
    if (!cuenta) return noAutenticado(c);
    const id = esquemaDeId.safeParse(c.req.param('id'));
    if (!id.success) return noEncontrado(c);
    const resultado = await cancelarCirculo(ctx, cuenta.id, id.data);
    if (resultado === 'no_encontrado') return noEncontrado(c);
    if (resultado === 'ya_no_se_puede') {
      return c.json(error('ya_no_se_puede', 'Este círculo ya no se puede cancelar.'), 409);
    }
    return c.body(null, 204);
  });

  // ---------- Invitaciones ----------

  app.get('/api/invitaciones/:codigo', async (c) => {
    const codigo = c.req.param('codigo');
    if (!CODIGO_DE_CIRCULO.test(codigo)) return noEncontrado(c);
    const vista = await vistaDeInvitacion(ctx, codigo, c.get('cuenta')?.id ?? null);
    return vista ? c.json({ invitacion: vista }) : noEncontrado(c);
  });

  app.post('/api/invitaciones/:codigo/entrar', async (c) => {
    const cuenta = c.get('cuenta');
    if (!cuenta) return noAutenticado(c);
    const codigo = c.req.param('codigo');
    if (!CODIGO_DE_CIRCULO.test(codigo)) return noEncontrado(c);

    const resultado = await entrarAlCirculo(ctx, cuenta, codigo);
    if (!resultado.ok) {
      switch (resultado.motivo) {
        case 'falta_nombre':
          return c.json(error('falta_nombre', 'Antes de entrar, escribe tu nombre.'), 409);
        case 'no_existe':
          return noEncontrado(c);
        case 'cancelado':
          return c.json(error('cancelado', 'Este círculo se canceló.'), 410);
        case 'lleno':
          return c.json(error('lleno', 'Este círculo ya se llenó.'), 409);
      }
    }
    const respuesta: RespuestaDeEntrar = { id: resultado.id, yaEstaba: resultado.yaEstaba };
    return c.json(respuesta);
  });

  app.notFound((c) => c.json(error('no_encontrado', 'No encontramos lo que buscas.'), 404));
  app.onError((e, c) => {
    // El mensaje del error puede traer datos de la base: no se escribe nada más.
    console.error('Error en la API:', e instanceof Error ? e.name : 'desconocido');
    return c.json(error('error', 'Algo salió mal. Intenta de nuevo.'), 500);
  });

  return app;
}
