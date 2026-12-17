// Lo que el SDK de Stellar espera encontrar y Hermes (el motor de la app) no trae.
// Debe importarse antes que cualquier otra cosa (primera línea de index.ts).
//
// - crypto.getRandomValues: para crear llaves nuevas con números al azar seguros
//   (viene de expo-crypto, que sí está en Expo Go).
// - Buffer: el SDK lo usa por dentro para XDR y firmas.
import { Buffer } from 'buffer';
import { getRandomValues } from 'expo-crypto';

const global_ = globalThis as unknown as {
  Buffer?: typeof Buffer;
  crypto?: { getRandomValues?: typeof getRandomValues };
};

if (typeof global_.Buffer === 'undefined') {
  global_.Buffer = Buffer;
}

if (!global_.crypto) {
  global_.crypto = {};
}
if (typeof global_.crypto.getRandomValues !== 'function') {
  global_.crypto.getRandomValues = getRandomValues;
}
