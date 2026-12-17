import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { config } from './red';

describe('red', () => {
  it('lee el despliegue de testnet del repositorio', () => {
    const json = JSON.parse(readFileSync(join(__dirname, '../../../../contracts/despliegues/testnet.json'), 'utf8'));
    expect(config.red).toBe('testnet');
    expect(config.token.contrato).toBe(json.token.contrato);
  });
});
