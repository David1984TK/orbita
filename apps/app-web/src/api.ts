// El cliente de la API. Todo pasa por aquí: las pantallas no llaman a `fetch`.
//
// La API vive en el mismo dominio que la app (/api), así que el navegador manda
// la cookie de sesión solo. Los errores esperados (código incorrecto, círculo
// lleno) llegan como `ErrorApi` con un mensaje listo para mostrar.

import { VERSION_DEL_AVISO } from '@dominio/aviso';
import type {
  Avisos,
  Cuenta,
  CuerpoDeCrearCirculo,
  DetalleDeCirculo,
  ErrorDeApi,
  RespuestaDeEntrar,
  RespuestaDeGrifo,
  RespuestaDeReto,
  RespuestaDeVerificar,
  ResumenDeCirculo,
  VistaDeInvitacion,
} from '@api';

export type { Avisos, Cuenta, DetalleDeCirculo, RespuestaDeGrifo, ResumenDeCirculo, VistaDeInvitacion };

export class ErrorApi extends Error {
  constructor(
    readonly estado: number,
    readonly codigo: string,
    mensaje: string,
    readonly detalle?: Partial<ErrorDeApi>,
  ) {
    super(mensaje);
  }

  /** El texto listo para mostrar a la persona. */
  get mensaje(): string {
    return this.message;
  }
}

const SIN_CONEXION = 'No pudimos conectarnos. Revisa tu internet e intenta de nuevo.';
const ALGO_SALIO_MAL = 'Algo salió mal. Intenta de nuevo.';

let alPerderLaSesion: (() => void) | null = null;
/** La sesión avisa aquí para enterarse si el servidor deja de reconocerla. */
export function alPerderSesion(fn: (() => void) | null): void {
  alPerderLaSesion = fn;
}

async function pedir<T>(metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`/api${ruta}`, {
      method: metodo,
      credentials: 'same-origin',
      headers: cuerpo === undefined ? undefined : { 'content-type': 'application/json' },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
  } catch {
    throw new ErrorApi(0, 'sin_conexion', SIN_CONEXION);
  }
  if (respuesta.status === 204) return undefined as T;

  const json = (await respuesta.json().catch(() => null)) as (T & Partial<ErrorDeApi>) | null;
  if (!respuesta.ok) {
    const codigo = json?.error ?? 'error';
    if (respuesta.status === 401 && codigo === 'no_autenticado') alPerderLaSesion?.();
    // Un 502 o 504 del proxy llega sin JSON: no hay mensaje del servidor que mostrar.
    throw new ErrorApi(respuesta.status, codigo, json?.mensaje ?? ALGO_SALIO_MAL, json ?? undefined);
  }
  // El 202 `sin_confirmar` del grifo trae JSON de error con `respuesta.ok` en true:
  // se trata como ErrorApi (estado 202, codigo 'sin_confirmar') para que nunca pase por éxito.
  if (respuesta.status === 202 && json?.error) {
    throw new ErrorApi(202, json.error, json.mensaje ?? ALGO_SALIO_MAL, json);
  }
  return json as T;
}

export const api = {
  pedirCodigo: (correo: string) => pedir<void>('POST', '/auth/codigo', { correo, avisoAceptado: VERSION_DEL_AVISO }),
  verificar: (correo: string, codigo: string) => pedir<RespuestaDeVerificar>('POST', '/auth/verificar', { correo, codigo, avisoAceptado: VERSION_DEL_AVISO }),
  salir: () => pedir<void>('POST', '/auth/salir'),

  yo: () => pedir<{ cuenta: Cuenta }>('GET', '/yo').then((r) => r.cuenta),
  guardarNombre: (nombre: string) => pedir<{ cuenta: Cuenta }>('PATCH', '/yo', { nombre }).then((r) => r.cuenta),
  guardarAvisos: (avisos: Partial<Avisos>) => pedir<{ cuenta: Cuenta }>('PATCH', '/yo', { avisos }).then((r) => r.cuenta),
  eliminarCuenta: () => pedir<void>('DELETE', '/yo'),

  misCirculos: () => pedir<{ circulos: ResumenDeCirculo[] }>('GET', '/circulos').then((r) => r.circulos),
  crearCirculo: (cuerpo: CuerpoDeCrearCirculo) =>
    pedir<{ circulo: DetalleDeCirculo }>('POST', '/circulos', cuerpo).then((r) => r.circulo),
  circulo: (id: string) => pedir<{ circulo: DetalleDeCirculo }>('GET', `/circulos/${encodeURIComponent(id)}`).then((r) => r.circulo),
  cancelarCirculo: (id: string) => pedir<void>('POST', `/circulos/${encodeURIComponent(id)}/cancelar`),

  retoDeDireccion: () => pedir<RespuestaDeReto>('GET', '/yo/direccion/reto'),
  guardarDireccion: (direccion: string, firma: string) =>
    pedir<{ cuenta: Cuenta }>('PUT', '/yo/direccion', { direccion, firma }).then((r) => r.cuenta),
  registrarEnRed: (id: string, circuloEnRed: number) =>
    pedir<{ circulo: DetalleDeCirculo }>('POST', `/circulos/${encodeURIComponent(id)}/red`, { circuloEnRed }).then((r) => r.circulo),
  /** 10,000 PESOS de prueba. Éxito = RespuestaDeGrifo. Si el servidor responde 202 `sin_confirmar`
   *  lanza ErrorApi con `estado === 202` y `detalle.proximaEn`; 429 `espera` también trae `detalle.proximaEn`. */
  pedirPesosDePrueba: () => pedir<RespuestaDeGrifo>('POST', '/pruebas/pesos'),

  invitacion: (codigo: string) =>
    pedir<{ invitacion: VistaDeInvitacion }>('GET', `/invitaciones/${encodeURIComponent(codigo)}`).then((r) => r.invitacion),
  entrarAlCirculo: (codigo: string) => pedir<RespuestaDeEntrar>('POST', `/invitaciones/${encodeURIComponent(codigo)}/entrar`),
};
