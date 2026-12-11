// Arranque local: `npm run dev`. En desarrollo la base vive en .pglite/ y el
// código por correo se escribe en esta consola.

import { serve } from '@hono/node-server';
import { crearApp } from './app';
import { enConsola, porCorreo, sinProveedor } from './auth/enviador';
import { abrirBase } from './base/conexion';
import { leerConfig } from './config';

const config = leerConfig();
const { db } = await abrirBase({
  url: process.env.DATABASE_URL,
  carpetaLocal: config.entorno === 'produccion' ? undefined : '.pglite',
});

// El correo sale por Resend si hay llave y remitente; si no, en producción no se
// manda nada (falla en vez de fingir) y en desarrollo el código va a la consola.
const { RESEND_API_KEY, CORREO_REMITENTE } = process.env;
const enviador =
  RESEND_API_KEY && CORREO_REMITENTE
    ? porCorreo({ apiKey: RESEND_API_KEY, remitente: CORREO_REMITENTE })
    : config.entorno === 'produccion'
      ? sinProveedor
      : enConsola;

const app = crearApp({ db, config, enviador, ahora: () => new Date() });
const puerto = Number(process.env.PUERTO ?? 8787);
serve({ fetch: app.fetch, port: puerto, hostname: '127.0.0.1' }, () => {
  console.log(`API de Órbita en http://127.0.0.1:${puerto} (${config.entorno})`);
});
