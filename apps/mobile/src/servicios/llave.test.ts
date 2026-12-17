import { crearLlave } from './llave';

describe('llave simulada (solo desarrollo)', () => {
  it('crea la llave sin pedir nada', async () => {
    await expect(crearLlave(true).crearLlave('ana@ejemplo.com')).resolves.toEqual({ ok: true });
  });
});

describe('llave fuera de desarrollo', () => {
  it('nunca finge haber creado una llave: falla por no haber passkeys reales', async () => {
    await expect(crearLlave(false).crearLlave('ana@ejemplo.com')).rejects.toThrow();
  });
});
