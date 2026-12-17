// Integración real contra testnet. Solo corre con ORBITA_TESTNET=1.
// Los pesos de prueba los reparte el emisor (su llave vive en el CLI de Stellar,
// nunca aquí; la garantía de una cuenta nueva en el lugar 0 supera 2000 pesos, por eso 5000): se fondean con `contracts/scripts/testnet.sh pesos <G> <cantidad>`.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { llaveDeDesarrollo } from './llaveDeDesarrollo';
import { aportar, cobrarTurno, crearCirculo, leerCirculo, pendientes, saldoDePesos, unirse, vencimiento } from './circulo';
import { pesosAUnidades } from './red';

const corre = process.env.ORBITA_TESTNET === '1';
const script = fileURLToPath(new URL('../../../../contracts/scripts/testnet.sh', import.meta.url));

describe.skipIf(!corre)('círculo de 5 en testnet', () => {
  it('crea, une, aporta y cobra', async () => {
    const llaves = Array.from({ length: 5 }, () => llaveDeDesarrollo({ memoria: true }));
    for (const k of llaves) {
      await k.prepararCuenta();
      execFileSync(script, ['pesos', k.direccion(), '5000'], { stdio: 'pipe' });
    }
    const hashes: Record<string, string> = {};
    const { circuloId, hash } = await crearCirculo(llaves[0], { cuotaPesos: 600, integrantes: 5, posicion: 0 });
    hashes.crear = hash;
    for (let i = 1; i < 5; i++) hashes[`unirse${i + 1}`] = (await unirse(llaves[i], circuloId, i)).hash;
    const c = await leerCirculo(circuloId);
    expect(c.estado).toBe('Activo');
    expect((await pendientes(circuloId)).length).toBe(5);
    expect(await vencimiento(circuloId)).toBeGreaterThan(0);
    for (let i = 0; i < 5; i++) hashes[`aportar${i + 1}`] = (await aportar(llaves[i], circuloId)).hash;
    expect((await pendientes(circuloId)).length).toBe(0);
    const antes = await saldoDePesos(llaves[0].direccion());
    hashes.cobrar = (await cobrarTurno(llaves[1], circuloId)).hash;
    expect(await saldoDePesos(llaves[0].direccion())).toBeGreaterThan(antes);
    expect(pesosAUnidades(600)).toBe(c.cuota);
    const registro = JSON.stringify({ circuloId, hashes }, null, 1);
    console.log('CIRCULO', registro);
    if (process.env.ORBITA_REGISTRO) writeFileSync(process.env.ORBITA_REGISTRO, registro);
  }, 600_000);
});
