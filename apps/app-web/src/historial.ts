// Los hashes de las acciones de la propia persona no se pueden leer del contrato,
// así que se guardan en este navegador (`orbita.historial.<círculo en red>`) para
// enlazar cada aporte y cobro a Stellar Expert.

export interface HashesGuardados {
  /** Ronda (base cero) -> hash de mi aporte. */
  aportes: Record<string, string>;
  /** Ronda (base cero) -> hash de mi cobro. */
  cobros: Record<string, string>;
  /** Dirección de quien cerró -> hash del cierre (devolución de garantía). */
  garantias: Record<string, string>;
}

export const claveDeHistorial = (circuloEnRed: number) => `orbita.historial.${circuloEnRed}`;

const vacio = (): HashesGuardados => ({ aportes: {}, cobros: {}, garantias: {} });

const soloTextos = (x: unknown): Record<string, string> => {
  const r: Record<string, string> = {};
  if (x && typeof x === 'object') {
    for (const [k, v] of Object.entries(x)) if (typeof v === 'string' && v) r[k] = v;
  }
  return r;
};

export function leerHashes(circuloEnRed: number, almacen: Pick<Storage, 'getItem'> = localStorage): HashesGuardados {
  try {
    const crudo = almacen.getItem(claveDeHistorial(circuloEnRed));
    if (!crudo) return vacio();
    const o = JSON.parse(crudo) as Partial<HashesGuardados>;
    return { aportes: soloTextos(o.aportes), cobros: soloTextos(o.cobros), garantias: soloTextos(o.garantias) };
  } catch {
    return vacio();
  }
}

export function guardarHash(
  circuloEnRed: number,
  tipo: 'aporte' | 'cobro' | 'garantia',
  /** Ronda (base cero); para `garantia`, la dirección de quien cerró. */
  ronda: number | string,
  hash: string,
  almacen: Pick<Storage, 'getItem' | 'setItem'> = localStorage,
): void {
  const actual = leerHashes(circuloEnRed, almacen);
  const lista = tipo === 'aporte' ? actual.aportes : tipo === 'cobro' ? actual.cobros : actual.garantias;
  if (lista[String(ronda)]) return; // ya hay un hash de esa ronda: no se pisa
  lista[String(ronda)] = hash;
  try {
    almacen.setItem(claveDeHistorial(circuloEnRed), JSON.stringify(actual));
  } catch {
    // Sin espacio o sin permiso: el historial del contrato sigue ahí, solo falta el enlace.
  }
}
