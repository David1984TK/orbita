// Solo desarrollo. `App.tsx` lo carga con `require` dentro de `if (__DEV__)`, así
// en una versión instalable ni este archivo ni la pantalla ni el SDK de Stellar
// entran al paquete por este camino.
import type { ReactElement } from 'react';
import { PruebaDeFirmaScreen } from '../screens/PruebaDeFirmaScreen';
import { llaveDeDesarrollo } from '../servicios/llaveDeDesarrollo';
import { pruebaDeFirma } from '../servicios/pruebaDeFirma';

export function crearPantallaDePrueba(): (onVolver: () => void) => ReactElement {
  return (onVolver) => (
    <PruebaDeFirmaScreen obtenerLlave={() => llaveDeDesarrollo()} firmar={(f) => pruebaDeFirma(f)} onVolver={onVolver} />
  );
}
