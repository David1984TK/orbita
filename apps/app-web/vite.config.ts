import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Las reglas del dominio (comisiones, formato de montos, la rueda) se escriben
// una sola vez, en la app móvil, y la web las importa de ahí con `@dominio`.
// Cuando exista `packages/`, este alias apuntará al paquete compartido.
const dominio = fileURLToPath(new URL('../mobile/src/domain', import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@dominio': dominio },
  },
  server: {
    fs: { allow: ['.', dominio] },
  },
});
