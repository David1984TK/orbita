// Armado común de las pruebas: una base PGlite en memoria con las migraciones
// reales, un enviador que guarda los códigos y un reloj que se puede mover.

import { sql } from 'drizzle-orm';
import { VERSION_DEL_AVISO } from '@dominio';
import { crearApp } from '../app';
import { enMemoria } from '../auth/enviador';
import { abrirBase, migrarPostgres } from '../base/conexion';
import { leerConfig } from '../config';
import type { Contexto } from '../contexto';

export const ORIGEN = 'http://127.0.0.1:5174';

export async function crearEntorno(sobrescribir: Partial<Pick<Contexto, 'enviador'>> = {}) {
  // Por omisión las pruebas corren en PGlite. Con URL_POSTGRES_DE_PRUEBA corren
  // contra un Postgres de verdad (por ejemplo uno de Docker), que es lo que
  // demuestra que los bloqueos entre transacciones funcionan.
  const urlReal = process.env.URL_POSTGRES_DE_PRUEBA;
  if (urlReal) await migrarPostgres(urlReal);
  const conexion = await abrirBase({ url: urlReal });
  if (urlReal) {
    await conexion.db.execute(
      sql`truncate table eventos, consentimientos, preferencias_de_avisos, integrantes, circulos, sesiones, codigos_de_verificacion, cuentas restart identity cascade`,
    );
  }
  const enviador = enMemoria();
  let ahora = new Date('2026-12-10T12:00:00Z');
  const ctx: Contexto = {
    db: conexion.db,
    config: leerConfig({ ENTORNO: 'prueba' } as NodeJS.ProcessEnv),
    enviador: sobrescribir.enviador ?? enviador,
    ahora: () => ahora,
  };
  const app = crearApp(ctx);

  /** Una petición a la API, con el origen y la cookie que mandaría el navegador. */
  async function llamar(
    metodo: string,
    ruta: string,
    opciones: { cuerpo?: unknown; cookie?: string; origen?: string | null; ip?: string } = {},
  ) {
    // Las pruebas aceptan el aviso por omisión; las que prueban lo contrario lo
    // pasan explícito (`avisoAceptado: undefined` lo omite).
    const esEntrada = ruta.startsWith('/api/auth/codigo') || ruta.startsWith('/api/auth/verificar');
    if (esEntrada && opciones.cuerpo && typeof opciones.cuerpo === 'object' && !('avisoAceptado' in opciones.cuerpo)) {
      opciones = { ...opciones, cuerpo: { ...opciones.cuerpo, avisoAceptado: VERSION_DEL_AVISO } };
    }
    const cabeceras: Record<string, string> = {};
    if (opciones.origen !== null && metodo !== 'GET') cabeceras.origin = opciones.origen ?? ORIGEN;
    if (opciones.cuerpo !== undefined) cabeceras['content-type'] = 'application/json';
    if (opciones.cookie) cabeceras.cookie = opciones.cookie;
    if (opciones.ip) cabeceras['x-real-ip'] = opciones.ip;
    const respuesta = await app.request(ruta, {
      method: metodo,
      headers: cabeceras,
      body: opciones.cuerpo === undefined ? undefined : JSON.stringify(opciones.cuerpo),
    });
    const texto = await respuesta.text();
    return {
      estado: respuesta.status,
      cabeceras: respuesta.headers,
      texto,
      json: (texto ? JSON.parse(texto) : null) as any,
    };
  }

  /** Pide el código, lo toma del enviador y verifica. Devuelve la cookie de la sesión. */
  async function iniciarSesion(correo: string, ip = '1.1.1.1'): Promise<{ cookie: string; cuenta: any; esNueva: boolean }> {
    const pedido = await llamar('POST', '/api/auth/codigo', { cuerpo: { correo }, ip });
    if (pedido.estado !== 204) throw new Error(`No se pudo pedir el código: ${pedido.estado} ${pedido.texto}`);
    const enviado = enviador.enviados.at(-1);
    if (!enviado) throw new Error('El enviador no recibió nada.');
    const verificado = await llamar('POST', '/api/auth/verificar', { cuerpo: { correo, codigo: enviado.codigo }, ip });
    if (verificado.estado !== 200) throw new Error(`No se pudo verificar: ${verificado.estado} ${verificado.texto}`);
    const cookie = (verificado.cabeceras.get('set-cookie') ?? '').split(';')[0] ?? '';
    return { cookie, cuenta: verificado.json.cuenta, esNueva: verificado.json.esNueva };
  }

  return {
    ctx,
    app,
    db: conexion.db,
    enviador,
    llamar,
    iniciarSesion,
    avanzar(ms: number) {
      ahora = new Date(ahora.getTime() + ms);
    },
    ahora: () => ahora,
    cerrar: conexion.cerrar,
  };
}

export type Entorno = Awaited<ReturnType<typeof crearEntorno>>;

let siguiente = 1;
/** Un correo distinto cada vez. */
export const correoNuevo = (): string => `persona${siguiente++}@ejemplo.test`;
