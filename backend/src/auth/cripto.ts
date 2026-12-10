import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

export const sha256 = (texto: string): string => createHash('sha256').update(texto).digest('hex');

export const hmac = (secreto: string, texto: string): string =>
  createHmac('sha256', secreto).update(texto).digest('hex');

/** Compara en tiempo constante, para no filtrar nada por el tiempo que tarda. */
export function iguales(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** 32 bytes aleatorios: el token de la sesión. */
export const tokenAleatorio = (): string => randomBytes(32).toString('base64url');

/** Seis dígitos de un generador criptográfico (con ceros a la izquierda). */
export const codigoDeSeisDigitos = (): string => String(randomInt(0, 1_000_000)).padStart(6, '0');

// Sin letras que se confunden entre sí (l, i, o, 0, 1).
const ALFABETO = 'abcdefghjkmnpqrstuvwxyz23456789';

/** El código que va en el enlace de un círculo: largo y no adivinable. */
export function codigoDeCirculo(largo = 10): string {
  let codigo = '';
  for (let i = 0; i < largo; i += 1) codigo += ALFABETO[randomInt(0, ALFABETO.length)];
  return codigo;
}
