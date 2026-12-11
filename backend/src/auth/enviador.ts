// Cómo llega el código a la persona. Es una pieza intercambiable: el servidor
// no sabe si el mensaje sale por correo, por consola o a una lista de pruebas.

import { VIGENCIA_DEL_CODIGO_MS } from './codigos';

export type Enviador = {
  /** Manda el código a ese correo (ya normalizado). Lanza un error si no se pudo. */
  enviarCodigo(correo: string, codigo: string): Promise<void>;
};

export class SinProveedorDeCodigos extends Error {
  constructor() {
    super('No hay un proveedor configurado para mandar códigos.');
  }
}

/** "a•••@e•••.mx": para logs y mensajes, nunca la dirección completa. */
export function enmascarar(correo: string): string {
  const [local = '', dominio = ''] = correo.split('@');
  const punto = dominio.indexOf('.');
  if (!local || punto < 1) return '••••';
  return `${local[0]}•••@${dominio[0]}•••${dominio.slice(punto)}`;
}

/** Solo desarrollo: escribe el código en la consola del servidor. */
export const enConsola: Enviador = {
  async enviarCodigo(correo, codigo) {
    console.log(`[código por correo] ${enmascarar(correo)} → ${codigo}`);
  },
};

/**
 * Producción sin proveedor configurado: falla en vez de aceptar cualquier cosa,
 * igual que las versiones "sin servidor" de apps/mobile/src/servicios.
 */
export const sinProveedor: Enviador = {
  async enviarCodigo() {
    throw new SinProveedorDeCodigos();
  },
};

/** Para las pruebas: guarda lo que se habría mandado. */
export function enMemoria(): Enviador & { enviados: { correo: string; codigo: string }[] } {
  const enviados: { correo: string; codigo: string }[] = [];
  return {
    enviados,
    async enviarCodigo(correo, codigo) {
      enviados.push({ correo, codigo });
    },
  };
}

export type OpcionesDeResend = {
  apiKey: string;
  /** Por ejemplo: "Órbita <acceso@tuorbita.com.mx>". El dominio tiene que estar verificado en Resend. */
  remitente: string;
  /** Solo para pruebas. */
  fetch?: typeof fetch;
};

/** El texto del correo. No lleva ningún enlace: el código se escribe en la app. */
export function correoDelCodigo(codigo: string) {
  const minutos = Math.round(VIGENCIA_DEL_CODIGO_MS / 60_000);
  const texto = [
    `Tu código para entrar a Órbita es ${codigo}.`,
    '',
    `Vence en ${minutos} minutos y sirve una sola vez.`,
    'Si tú no lo pediste, ignora este correo: sin el código nadie puede entrar a tu cuenta.',
  ].join('\n');
  const html = `<p>Tu código para entrar a Órbita es:</p><p style="font-size:32px;font-weight:700;letter-spacing:6px;margin:8px 0">${codigo}</p><p>Vence en ${minutos} minutos y sirve una sola vez.</p><p style="color:#666">Si tú no lo pediste, ignora este correo: sin el código nadie puede entrar a tu cuenta.</p>`;
  return { asunto: `${codigo} es tu código de Órbita`, texto, html };
}

/** Manda el código por correo con la API de Resend (https://resend.com/docs/api-reference/emails/send-email). */
export function porCorreo({ apiKey, remitente, fetch: peticion = fetch }: OpcionesDeResend): Enviador {
  return {
    async enviarCodigo(correo, codigo) {
      const { asunto, texto, html } = correoDelCodigo(codigo);
      const respuesta = await peticion('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({ from: remitente, to: [correo], subject: asunto, text: texto, html }),
        signal: AbortSignal.timeout(10_000),
      });
      // Solo el estado: la respuesta y la petición traen la dirección de la persona.
      if (!respuesta.ok) throw new Error(`El proveedor de correo respondió ${respuesta.status}.`);
    },
  };
}
