// Formato de montos en pesos, con la misma regla que la app móvil.

import { formatearMonto } from '@dominio/formato';

/** 600 → "$600"; con centavos: 600 → "$600.00". */
export function pesos(monto: number, centavos = false): string {
  return formatearMonto(monto, 'pesos', { centavos });
}
