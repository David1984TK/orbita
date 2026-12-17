// Arranque local: `npm run dev`. En desarrollo la base vive en .pglite/ y el
// código por correo se escribe en esta consola.

import { serve } from '@hono/node-server';
import { crearApp } from './app';
import { elegirEnviador } from './auth/enviador';
import { abrirBase } from './base/conexion';
import { leerConfig } from './config';
import { cadenaPorRpc, grifoDeTestnet } from './red/stellar';

const config = leerConfig();
const { db } = await abrirBase({
  url: process.env.DATABASE_URL,
  carpetaLocal: config.entorno === 'produccion' ? undefined : '.pglite',
});

// El correo sale por Gmail si hay GMAIL_USUARIO y GMAIL_CONTRASENA_APP; si no, por Resend si hay
// llave y remitente; si no, en producción no se manda nada (falla en vez de fingir) y en
// desarrollo el código va a la consola. Ninguna credencial se imprime.
const enviador = elegirEnviador(process.env, config.entorno);

// El grifo solo existe en testnet y con la llave del emisor de PESOS en el entorno.
// El secreto no se imprime ni se guarda en ningún otro lado.
const { stellar } = config;
const secretoDelEmisor = process.env.PESOS_EMISOR_SECRETO;
const grifo =
  config.red === 'testnet' && config.grifoPermitido && secretoDelEmisor
    ? grifoDeTestnet({ ...stellar, secretoDelEmisor, codigo: stellar.codigoDePesos })
    : null;
const cadena = cadenaPorRpc(stellar);

const app = crearApp({ db, config, enviador, cadena, grifo, ahora: () => new Date() });
const puerto = Number(process.env.PUERTO ?? 8787);
serve({ fetch: app.fetch, port: puerto, hostname: '127.0.0.1' }, () => {
  console.log(`API de Órbita en http://127.0.0.1:${puerto} (${config.entorno})`);
});
