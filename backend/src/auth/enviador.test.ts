import { describe, expect, it, vi } from 'vitest';
import {
  correoDelCodigo,
  elegirEnviador,
  enConsola,
  enmascarar,
  porCorreo,
  porGmail,
  sinProveedor,
} from './enviador';

describe('enmascarar', () => {
  it('no deja ver la dirección completa', () => {
    expect(enmascarar('ana.reyes@correo.com.mx')).toBe('a•••@c•••.com.mx');
    expect(enmascarar('sin-arroba')).toBe('••••');
  });
});

describe('correo con el código', () => {
  it('lleva el código en el asunto y el texto, y ningún enlace', () => {
    const { asunto, texto, html } = correoDelCodigo('123456');
    expect(asunto).toContain('123456');
    expect(texto).toContain('123456');
    expect(texto + html).not.toMatch(/https?:\/\//);
  });
});

describe('porCorreo (Resend)', () => {
  it('manda un solo destinatario con la llave y sin tocar nada más', async () => {
    const llamadas: { url: string; init: RequestInit }[] = [];
    const enviador = porCorreo({
      apiKey: 're_prueba',
      remitente: 'Órbita <acceso@ejemplo.test>',
      fetch: (async (url: string, init: RequestInit) => {
        llamadas.push({ url, init });
        return new Response('{}', { status: 200 });
      }) as unknown as typeof fetch,
    });
    await enviador.enviarCodigo('ana@ejemplo.test', '123456');

    expect(llamadas).toHaveLength(1);
    expect(llamadas[0]!.url).toBe('https://api.resend.com/emails');
    expect((llamadas[0]!.init.headers as Record<string, string>).authorization).toBe('Bearer re_prueba');
    const cuerpo = JSON.parse(llamadas[0]!.init.body as string);
    expect(cuerpo.to).toEqual(['ana@ejemplo.test']);
    expect(cuerpo.from).toBe('Órbita <acceso@ejemplo.test>');
  });

  it('si el proveedor falla, lanza un error que no contiene la dirección', async () => {
    const enviador = porCorreo({
      apiKey: 're_prueba',
      remitente: 'Órbita <acceso@ejemplo.test>',
      fetch: (async () => new Response('{"to":"ana@ejemplo.test"}', { status: 422 })) as unknown as typeof fetch,
    });
    const error = await enviador.enviarCodigo('ana@ejemplo.test', '123456').catch((e: Error) => e);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain('422');
    expect((error as Error).message).not.toContain('ana@');
  });
});

describe('porGmail', () => {
  const base = { usuario: 'orbita@gmail.com', contrasenaDeAplicacion: 'abcd efgh ijkl mnop' };

  it('manda al destinatario correcto, desde la cuenta de Gmail y sin enlaces', async () => {
    const mensajes: Record<string, string>[] = [];
    const enviador = porGmail({
      ...base,
      transporte: { sendMail: async (m) => void mensajes.push(m) },
    });
    await enviador.enviarCodigo('ana@ejemplo.test', '123456');

    expect(mensajes).toHaveLength(1);
    expect(mensajes[0]!.to).toBe('ana@ejemplo.test');
    expect(mensajes[0]!.from).toBe('"Órbita" <orbita@gmail.com>');
    expect(mensajes[0]!.subject).toContain('123456');
    expect(mensajes[0]!.text).toContain('123456');
    expect(mensajes[0]!.text! + mensajes[0]!.html).not.toMatch(/https?:\/\//);
  });

  it('traduce el error del proveedor sin la dirección ni la contraseña', async () => {
    const enviador = porGmail({
      ...base,
      transporte: {
        sendMail: async () => {
          throw Object.assign(new Error('550 ana@ejemplo.test rechazado, pass abcd efgh ijkl mnop'), {
            responseCode: 550,
          });
        },
      },
    });
    const error = (await enviador.enviarCodigo('ana@ejemplo.test', '123456').catch((e: Error) => e)) as Error;
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toContain('550');
    expect(error.message).not.toContain('ana@');
    expect(error.message).not.toContain('abcd');
    expect(error.message).not.toContain('gmail.com');
  });
});

describe('porGmail con errores raros', () => {
  it('un error null o undefined no rompe la traducción', async () => {
    for (const raro of [null, undefined]) {
      const enviador = porGmail({
        usuario: 'orbita@gmail.com',
        contrasenaDeAplicacion: 'x',
        transporte: {
          sendMail: async () => {
            throw raro;
          },
        },
      });
      const error = (await enviador.enviarCodigo('ana@ejemplo.test', '123456').catch((e: Error) => e)) as Error;
      expect(error.message).toBe('Gmail no pudo mandar el correo (desconocido).');
    }
  });
});

describe('elegirEnviador', () => {
  it('avisa si solo hay una de las dos variables de Gmail, sin imprimir valores', () => {
    for (const env of [{ GMAIL_USUARIO: 'secreto@gmail.com' }, { GMAIL_CONTRASENA_APP: 'clave-secreta' }]) {
      const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const enviador = elegirEnviador(env, 'produccion');
      expect(enviador).toBe(sinProveedor);
      expect(aviso).toHaveBeenCalledTimes(1);
      const texto = String(aviso.mock.calls[0]![0]);
      expect(texto).toContain('incompleta');
      expect(texto).not.toContain('secreto');
      expect(texto).not.toContain('clave-secreta');
      aviso.mockRestore();
    }
  });

  it('no avisa si no hay variables de Gmail o están las dos', () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    elegirEnviador({}, 'desarrollo');
    elegirEnviador({ GMAIL_USUARIO: 'a@gmail.com', GMAIL_CONTRASENA_APP: 'x' }, 'produccion');
    expect(aviso).not.toHaveBeenCalled();
    aviso.mockRestore();
  });

  const gmail = { GMAIL_USUARIO: 'orbita@gmail.com', GMAIL_CONTRASENA_APP: 'x' };
  const resend = { RESEND_API_KEY: 're_x', CORREO_REMITENTE: 'Órbita <a@ejemplo.test>' };

  it('Gmail gana sobre Resend', async () => {
    const porSmtp: string[] = [];
    const porResend: string[] = [];
    const enviador = elegirEnviador({ ...gmail, ...resend }, 'produccion', {
      transporte: { sendMail: async (m) => void porSmtp.push(m.to) },
      fetch: (async () => {
        porResend.push('x');
        return new Response('{}');
      }) as unknown as typeof fetch,
    });
    await enviador.enviarCodigo('ana@ejemplo.test', '123456');
    expect(porSmtp).toEqual(['ana@ejemplo.test']);
    expect(porResend).toHaveLength(0);
  });

  it('con Gmail incompleto, usa Resend', async () => {
    const porSmtp: string[] = [];
    const porResend: string[] = [];
    const enviador = elegirEnviador({ GMAIL_USUARIO: 'orbita@gmail.com', ...resend }, 'produccion', {
      transporte: { sendMail: async (m) => void porSmtp.push(m.to) },
      fetch: (async () => {
        porResend.push('x');
        return new Response('{}');
      }) as unknown as typeof fetch,
    });
    await enviador.enviarCodigo('ana@ejemplo.test', '123456');
    expect(porSmtp).toHaveLength(0);
    expect(porResend).toHaveLength(1);
  });

  it('sin nada: consola en desarrollo y sinProveedor en producción', () => {
    expect(elegirEnviador({}, 'desarrollo')).toBe(enConsola);
    expect(elegirEnviador({}, 'produccion')).toBe(sinProveedor);
  });
});
