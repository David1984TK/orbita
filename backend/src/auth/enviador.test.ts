import { describe, expect, it } from 'vitest';
import { correoDelCodigo, enmascarar, porCorreo } from './enviador';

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
