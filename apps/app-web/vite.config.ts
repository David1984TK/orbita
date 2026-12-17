import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Las reglas del dominio (comisiones, formato de montos, la rueda) se escriben
// una sola vez, en la app móvil, y la web las importa de ahí con `@dominio`.
// Cuando exista `packages/`, este alias apuntará al paquete compartido.
const dominio = fileURLToPath(new URL('../mobile/src/domain', import.meta.url));
// Los tipos de las respuestas de la API viven en el servidor y la web los importa
// con `@api`: si cambia una respuesta, el compilador avisa aquí.
const contrato = fileURLToPath(new URL('../../backend/src/contrato.ts', import.meta.url));
// Direcciones de los contratos desplegados: `@despliegue` las lee desde la web.
const archivoDespliegue = fileURLToPath(new URL('../../contracts/despliegues/testnet.json', import.meta.url));
const carpetaContratos = fileURLToPath(new URL('../../contracts/despliegues', import.meta.url));
const esTestnet = JSON.parse(readFileSync(archivoDespliegue, 'utf8')).red === 'testnet';
const servidor = fileURLToPath(new URL('../../backend', import.meta.url));

// La app vive en tuorbita.com.mx/app: se compila con esa base y se copia dentro
// de la landing al publicar (`npm run build:landing`).
export default defineConfig({
  base: '/app/',
  plugins: [react()],
  // La llave de desarrollo solo existe si el despliegue es testnet (ver stellar/llaveDeDesarrollo.ts).
  define: { __ES_TESTNET__: JSON.stringify(esTestnet) },
  resolve: {
    alias: { '@dominio': dominio, '@api': contrato, '@despliegue': archivoDespliegue },
  },
  server: {
    fs: { allow: ['.', dominio, servidor, carpetaContratos] },
    // La API corre aparte (`npm run dev` en backend/). El navegador la ve en el
    // mismo origen, igual que en producción, así la cookie de sesión funciona.
    proxy: { '/api': 'http://127.0.0.1:8787' },
  },
  preview: {
    proxy: { '/api': 'http://127.0.0.1:8787' },
  },
});
