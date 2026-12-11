import { describe, expect, it } from 'vitest';
import { avisoCompleto, DATOS_DEL_AVISO } from './aviso';

describe('aviso de privacidad', () => {
  it('mientras falte un dato del responsable, el aviso no está completo', () => {
    expect(avisoCompleto()).toBe(false);
    expect(avisoCompleto({ ...DATOS_DEL_AVISO, razonSocial: 'X', domicilio: 'Y', medioArco: 'privacidad@ejemplo.test' })).toBe(false);
  });

  it('con todos los datos, completo; un marcador sin llenar no cuenta', () => {
    const todos = { razonSocial: 'Ejemplo SA de CV', domicilio: 'Calle 1, CDMX', medioArco: 'privacidad@ejemplo.test', urlIntegral: 'https://ejemplo.test/privacidad' };
    expect(avisoCompleto(todos)).toBe(true);
    expect(avisoCompleto({ ...todos, domicilio: '[POR COMPLETAR: domicilio]' })).toBe(false);
    expect(avisoCompleto({ ...todos, medioArco: '   ' })).toBe(false);
  });
});
