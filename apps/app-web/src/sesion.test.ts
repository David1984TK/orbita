import { describe, expect, it } from 'vitest';
import { rutaSegura } from './sesion';

describe('rutaSegura', () => {
  it('acepta rutas de la propia app', () => {
    expect(rutaSegura('/')).toBe('/');
    expect(rutaSegura('/c/ABCDEFGHJK')).toBe('/c/ABCDEFGHJK');
    expect(rutaSegura('/circulos/nuevo')).toBe('/circulos/nuevo');
  });
  it('rechaza direcciones que sacarían a la persona de la app', () => {
    for (const mala of ['//otro-sitio.com', 'https://otro-sitio.com', 'javascript:alert(1)', '/\\otro', 'c/sin-barra', '', null, undefined]) {
      expect(rutaSegura(mala as string | null | undefined)).toBeNull();
    }
  });
});
