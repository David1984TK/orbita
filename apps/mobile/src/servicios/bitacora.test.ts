import { descripcionDelDispositivo, lineaDeBitacora } from './bitacora';

describe('línea de bitácora', () => {
  it('une fecha ISO, dispositivo, resultado y hash', () => {
    expect(
      lineaDeBitacora({ fecha: new Date('2026-12-17T10:00:00Z'), dispositivo: 'ios 18.2 iPhone15,2', resultado: 'ok', hash: 'abc123' }),
    ).toBe('2026-12-17T10:00:00.000Z | ios 18.2 iPhone15,2 | ok | abc123');
  });

  it('sin hash (error) pone un guion', () => {
    expect(lineaDeBitacora({ fecha: new Date('2026-12-17T10:00:00Z'), dispositivo: 'android 14', resultado: 'error' })).toBe(
      '2026-12-17T10:00:00.000Z | android 14 | error | -',
    );
  });

  it('describe el dispositivo con plataforma y versión', () => {
    expect(descripcionDelDispositivo()).toMatch(/^(ios|android) \S+/);
  });
});
