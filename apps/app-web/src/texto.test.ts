import { describe, expect, it } from 'vitest';
import { cuandoFue } from './tiempo';
import { iniciales, primerNombre } from './texto';

describe('iniciales', () => {
  it('toma la primera letra del primer nombre y del último apellido', () => {
    expect(iniciales('Marisol Reyes')).toBe('MR');
    expect(iniciales('Doña Mary Flores')).toBe('DF');
  });
  it('con un solo nombre usa su inicial; sin nombre, un punto', () => {
    expect(iniciales('Lupita')).toBe('L');
    expect(iniciales('   ')).toBe('·');
  });
  it('primerNombre ignora espacios de más', () => {
    expect(primerNombre('  Rosa   Martínez ')).toBe('Rosa');
  });
});

describe('cuandoFue', () => {
  const ahora = new Date(2026, 11, 9, 15, 0);
  it('cuenta por días del calendario, no por horas', () => {
    expect(cuandoFue(new Date(2026, 11, 9, 0, 5).toISOString(), ahora)).toBe('Hoy');
    expect(cuandoFue(new Date(2026, 11, 8, 23, 59).toISOString(), ahora)).toBe('Ayer');
    expect(cuandoFue(new Date(2026, 11, 6, 10, 0).toISOString(), ahora)).toBe('Hace 3 días');
  });
});
