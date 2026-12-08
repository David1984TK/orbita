// Las cifras que se ven en las pantallas de ejemplo salen de las reglas del
// dominio compartido con la app móvil. Si alguien cambia una comisión, estas
// pruebas avisan que las pantallas de la web cambian también.

import { describe, expect, it } from 'vitest';
import { desgloseDeAporte } from '@dominio/aporte';
import { desgloseDeRetiro } from '@dominio/retiro';
import { pesos } from '../dinero';
import { circuloActual, invitacion, misCirculos, personas } from './ejemplo';

describe('datos de ejemplo de la app web', () => {
  it('el aporte de la semana es la cuota más 0.5%', () => {
    const aporte = desgloseDeAporte(circuloActual.cuota);
    expect(pesos(aporte.total)).toBe('$603');
    expect(pesos(aporte.comision, true)).toBe('$3.00');
  });

  it('quien cobra recibe el bote menos 1% y $45', () => {
    const retiro = desgloseDeRetiro(circuloActual.cuota * circuloActual.integrantes, 'pesos');
    expect(pesos(retiro.bote)).toBe('$9,000');
    expect(pesos(retiro.recibes, true)).toBe('$8,865.00');
  });

  it('esta semana recibe exactamente una persona y no soy yo', () => {
    const reciben = personas.filter((p) => p.turno === circuloActual.semanaActual);
    expect(reciben).toHaveLength(1);
    expect(reciben[0].esYo).toBeFalsy();
  });

  it('mi turno en la lista coincide con el del círculo', () => {
    expect(personas.find((p) => p.esYo)?.turno).toBe(circuloActual.miTurno);
    expect(misCirculos.enCurso[0].miTurno).toBe(circuloActual.miTurno);
  });

  it('el bote de la invitación es cuota por integrantes', () => {
    expect(desgloseDeRetiro(invitacion.cuota * invitacion.integrantes, 'pesos').bote).toBe(5000);
  });
});
