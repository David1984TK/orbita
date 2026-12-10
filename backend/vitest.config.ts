import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Las reglas del dominio se escriben una sola vez, en la app móvil, y el
// servidor las importa de ahí con `@dominio` (igual que apps/app-web).
const dominio = fileURLToPath(new URL('../apps/mobile/src/domain', import.meta.url));

export default defineConfig({
  resolve: { alias: { '@dominio': dominio } },
  test: { environment: 'node' },
});
