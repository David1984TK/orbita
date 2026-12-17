// Integración real contra testnet. Solo corre con ORBITA_TESTNET=1.
import { llaveDeDesarrollo } from './llaveDeDesarrollo';
import { pruebaDeFirma } from './pruebaDeFirma';

const corre = process.env.ORBITA_TESTNET === '1';

(corre ? describe : describe.skip)('prueba de firma en testnet', () => {
  it('prepara una cuenta nueva y firma una llamada a contrato', async () => {
    const llave = await llaveDeDesarrollo({ memoria: true });
    const pasos: string[] = [];
    await llave.prepararCuenta((p) => pasos.push(p));
    const r = await pruebaDeFirma(llave);
    console.log('PRUEBA_DE_FIRMA', JSON.stringify({ direccion: llave.direccion(), pasos, ...r }));
    expect(r.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(r.ledger).toBeGreaterThan(0);
  }, 180_000);
});
