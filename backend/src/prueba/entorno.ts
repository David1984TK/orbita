// Armado común de las pruebas: una base PGlite en memoria con las migraciones
// reales, un enviador que guarda los códigos y un reloj que se puede mover.

import { sql } from 'drizzle-orm';
import { VERSION_DEL_AVISO } from '@dominio';
import { crearApp } from '../app';
import { enMemoria } from '../auth/enviador';
import { abrirBase, migrarPostgres } from '../base/conexion';
import { leerConfig } from '../config';
import type { Cadena, CirculoEnRed, Grifo } from '../red/tipos';
import { EnvioIncierto, SinLineaDeConfianza } from '../red/tipos';
import type { Contexto } from '../contexto';

export const ORIGEN = 'http://127.0.0.1:5174';

/** Cadena simulada: los círculos que existen "en el contrato" se ponen a mano. */
export function cadenaSimulada() {
  const circulos = new Map<number, CirculoEnRed>();
  const estado = { falla: false, consultas: 0 };
  const cadena: Cadena = {
    async leerCirculo(id) {
      estado.consultas += 1;
      if (estado.falla) throw new Error('RPC caído');
      return circulos.get(id) ?? null;
    },
  };
  return { cadena, circulos, estado };
}

/** Grifo simulado: guarda lo que se habría mandado. */
export function grifoSimulado() {
  const enviados: { direccion: string; pesos: number }[] = [];
  // `incierto`: la transacción sale pero no se alcanza a confirmar.
  const estado = { sinLinea: false, falla: false, incierto: false };
  const grifo: Grifo = {
    async enviarPesos(direccion, pesos) {
      if (estado.sinLinea) throw new SinLineaDeConfianza();
      if (estado.falla) throw new Error('RPC caído');
      enviados.push({ direccion, pesos });
      if (estado.incierto) throw new EnvioIncierto(`incierto${enviados.length}`);
      return { hash: `hash${enviados.length}` };
    },
  };
  return { grifo, enviados, estado };
}

type Sobrescribible = { enviador: Contexto['enviador']; grifo: Contexto['grifo']; config: Partial<Contexto['config']> };

export async function crearEntorno(sobrescribir: Partial<Sobrescribible> = {}) {
  // Por omisión las pruebas corren en PGlite. Con URL_POSTGRES_DE_PRUEBA corren
  // contra un Postgres de verdad (por ejemplo uno de Docker), que es lo que
  // demuestra que los bloqueos entre transacciones funcionan.
  const urlReal = process.env.URL_POSTGRES_DE_PRUEBA;
  if (urlReal) await migrarPostgres(urlReal);
  const conexion = await abrirBase({ url: urlReal });
  if (urlReal) {
    await conexion.db.execute(
      sql`truncate table intentos_de_invitacion, retos_de_direccion, entregas_de_prueba, eventos, consentimientos, preferencias_de_avisos, integrantes, circulos, sesiones, codigos_de_verificacion, cuentas restart identity cascade`,
    );
  }
  const enviador = enMemoria();
  let ahora = new Date('2026-12-10T12:00:00Z');
  const simCadena = cadenaSimulada();
  const simGrifo = grifoSimulado();
  const ctx: Contexto = {
    db: conexion.db,
    config: { ...leerConfig({ ENTORNO: 'prueba' } as NodeJS.ProcessEnv), ...sobrescribir.config },
    enviador: sobrescribir.enviador ?? enviador,
    cadena: simCadena.cadena,
    // `grifo: null` en sobrescribir lo apaga; sin nada, se usa el simulado.
    grifo: sobrescribir.grifo === undefined ? simGrifo.grifo : sobrescribir.grifo,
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
    cadena: simCadena,
    grifo: simGrifo,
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
