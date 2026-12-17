// Lo que el SDK de Stellar espera encontrar y Hermes (el motor de la app) no trae.
// Debe importarse antes que cualquier otra cosa (primera línea de index.ts).
//
// - getRandomValues: para crear llaves nuevas con números al azar seguros.
// - Buffer: el SDK lo usa por dentro para XDR y firmas.
import 'react-native-get-random-values';
import { Buffer } from 'buffer';

const global_ = globalThis as unknown as { Buffer?: typeof Buffer };
if (typeof global_.Buffer === 'undefined') {
  global_.Buffer = Buffer;
}
