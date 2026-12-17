/** @jest-environment node */
// Integración real contra testnet. Solo corre con ORBITA_TESTNET=1.
// Entorno node: jest-expo reemplaza fetch/XHR por los de RN y rompe las llamadas reales.
jest.mock('expo-secure-store', () => ({}), { virtual: true });

const g = globalThis as Record<string, unknown>;
g.__DEV__ ??= true;
// El preset de RN reemplaza fetch por uno que usa su XMLHttpRequest simulado. Se recuperan los
// reales de node (el módulo vm corre en el contexto principal, fuera del sandbox de jest).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const vm = require('node:vm') as { runInThisContext(codigo: string): unknown };
for (const nombre of ['fetch', 'Headers', 'Request', 'Response', 'FormData', 'AbortController', 'AbortSignal']) {
  g[nombre] = vm.runInThisContext(nombre);
}
delete g.XMLHttpRequest;

/* eslint-disable @typescript-eslint/no-require-imports */
const { llaveDeDesarrollo } = require('./llaveDeDesarrollo') as typeof import('./llaveDeDesarrollo');
const { pruebaDeFirma } = require('./pruebaDeFirma') as typeof import('./pruebaDeFirma');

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
