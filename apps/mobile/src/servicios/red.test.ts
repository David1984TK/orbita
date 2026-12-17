import despliegue from '../../../../contracts/despliegues/testnet.json';
import { config } from './red';

describe('red', () => {
  it('lee el despliegue de testnet del repositorio', () => {
    expect(config.red).toBe('testnet');
    expect(config.token.contrato).toBe(despliegue.token.contrato);
  });
});
