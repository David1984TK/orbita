// Cómo llega el código a la persona. Es una pieza intercambiable: el servidor
// no sabe si el mensaje sale por correo, por consola o a una lista de pruebas.

import nodemailer from 'nodemailer';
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

/** Lo mínimo del transporte de nodemailer que usamos; las pruebas inyectan uno falso. */
export type TransporteDeCorreo = {
  sendMail(mensaje: {
    from: string;
    to: string;
    subject: string;
    text: string;
    html: string;
  }): Promise<unknown>;
};

export type OpcionesDeGmail = {
  /** La dirección @gmail.com con la que se manda. También es el remitente real. */
  usuario: string;
  /** Contraseña de aplicación de 16 letras (no la contraseña de la cuenta). Nunca se registra. */
  contrasenaDeAplicacion: string;
  /** Solo el nombre que se ve, por ejemplo "Órbita". La dirección sigue siendo la de Gmail. */
  remitenteVisible?: string;
  /** Solo para pruebas: evita abrir la conexión SMTP. */
  transporte?: TransporteDeCorreo;
};

/**
 * Manda el código por Gmail (SMTP, smtp.gmail.com:465 con TLS). Es gratis, con límites:
 * - Una cuenta personal manda unos 500 destinatarios al día (Workspace, unos 2,000); al pasarse
 *   Gmail rechaza los envíos hasta el día siguiente. Sirve para pruebas y piloto, no para escala.
 * - El remitente siempre es la dirección @gmail.com; Gmail reescribe cualquier otro "from".
 * - Hace falta la verificación en dos pasos en la cuenta para poder crear la contraseña de aplicación
 *   (https://myaccount.google.com/apppasswords).
 * Sin enlaces de seguimiento: el correo es el mismo texto que el de Resend.
 */
export function porGmail({
  usuario,
  contrasenaDeAplicacion,
  remitenteVisible = 'Órbita',
  transporte,
}: OpcionesDeGmail): Enviador {
  const salida: TransporteDeCorreo =
    transporte ??
    nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: { user: usuario, pass: contrasenaDeAplicacion },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 10_000,
    });
  return {
    async enviarCodigo(correo, codigo) {
      const { asunto, texto, html } = correoDelCodigo(codigo);
      try {
        await salida.sendMail({
          from: `"${remitenteVisible.replace(/["\\\r\n]/g, '')}" <${usuario}>`,
          to: correo,
          subject: asunto,
          text: texto,
          html,
        });
      } catch (error) {
        // El error de SMTP puede traer la dirección de la persona o el usuario: solo el código.
        const e = (error ?? {}) as { responseCode?: number; code?: string };
        const detalle = e.responseCode ?? e.code ?? 'desconocido';
        throw new Error(`Gmail no pudo mandar el correo (${detalle}).`);
      }
    },
  };
}

/**
 * Qué enviador usar, por prioridad: Gmail, luego Resend, y si no hay ninguno,
 * consola en desarrollo y falla en producción.
 */
export function elegirEnviador(
  env: Record<string, string | undefined>,
  entorno: string,
  /** Solo para pruebas: transporte de Gmail y fetch de Resend falsos. */
  pruebas: { transporte?: TransporteDeCorreo; fetch?: typeof fetch } = {},
): Enviador {
  const { GMAIL_USUARIO, GMAIL_CONTRASENA_APP, GMAIL_REMITENTE_VISIBLE, RESEND_API_KEY, CORREO_REMITENTE } = env;
  if (Boolean(GMAIL_USUARIO) !== Boolean(GMAIL_CONTRASENA_APP)) {
    const falta = GMAIL_USUARIO ? 'GMAIL_CONTRASENA_APP' : 'GMAIL_USUARIO';
    console.warn(`[correo] Configuración de Gmail incompleta: falta ${falta}. Se ignora Gmail.`);
  }
  if (GMAIL_USUARIO && GMAIL_CONTRASENA_APP) {
    return porGmail({
      usuario: GMAIL_USUARIO,
      contrasenaDeAplicacion: GMAIL_CONTRASENA_APP,
      remitenteVisible: GMAIL_REMITENTE_VISIBLE || undefined,
      transporte: pruebas.transporte,
    });
  }
  if (RESEND_API_KEY && CORREO_REMITENTE) return porCorreo({ apiKey: RESEND_API_KEY, remitente: CORREO_REMITENTE, fetch: pruebas.fetch });
  return entorno === 'produccion' ? sinProveedor : enConsola;
}
