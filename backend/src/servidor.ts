// Arranque local: `npm run dev`. En desarrollo la base vive en .pglite/ y el
// código de WhatsApp se escribe en esta consola.

import { serve } from '@hono/node-server';
import { crearApp } from './app';
import { enConsola, sinProveedor } from './auth/enviador';
import { abrirBase } from './base/conexion';
import { leerConfig } from './config';

const config = leerConfig();
const { db } = await abrirBase({
  url: process.env.DATABASE_URL,
  carpetaLocal: config.entorno === 'produccion' ? undefined : '.pglite',
});

// Cuando se elija el proveedor de WhatsApp, se conecta aquí. Mientras tanto, en
// producción no se manda nada.
const enviador = config.entorno === 'produccion' ? sinProveedor : enConsola;

const app = crearApp({ db, config, enviador, ahora: () => new Date() });
const puerto = Number(process.env.PUERTO ?? 8787);
serve({ fetch: app.fetch, port: puerto, hostname: '127.0.0.1' }, () => {
  console.log(`API de Órbita en http://127.0.0.1:${puerto} (${config.entorno})`);
});
