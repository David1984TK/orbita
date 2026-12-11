// Correos electrónicos.
//
// El correo es la identidad de la persona en la web de Órbita: ahí llega el
// código para entrar. Lo importante es guardarlo siempre en la misma forma
// (minúsculas, sin espacios) para que "Ana@Mail.com " y "ana@mail.com" sean la
// misma cuenta. La validación es a propósito sencilla: lo que de verdad
// comprueba que el correo es de la persona es el código que se le manda.

/** El máximo que permite el estándar para una dirección completa. */
export const LARGO_MAXIMO_CORREO = 254;

export function normalizarCorreo(texto: string): string {
  return texto.normalize('NFKC').trim().toLowerCase();
}

const PARTE_LOCAL = /^[a-z0-9._%+-]+$/;
const ETIQUETA = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

/** Dirección con arroba, dominio con punto y solo caracteres comunes (sin acentos ni emojis). */
export function esCorreoValido(texto: string): boolean {
  const correo = normalizarCorreo(texto);
  if (correo.length === 0 || correo.length > LARGO_MAXIMO_CORREO) return false;

  const partes = correo.split('@');
  if (partes.length !== 2) return false;
  const [local, dominio] = partes as [string, string];

  if (local.length === 0 || local.length > 64 || !PARTE_LOCAL.test(local)) return false;
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;

  const etiquetas = dominio.split('.');
  if (etiquetas.length < 2) return false;
  if (!etiquetas.every((e) => e.length >= 1 && e.length <= 63 && ETIQUETA.test(e))) return false;
  return /^[a-z]{2,}$/.test(etiquetas[etiquetas.length - 1] as string);
}
