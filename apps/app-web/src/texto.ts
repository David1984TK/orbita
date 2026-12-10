/** "Marisol Reyes" → "MR". Con un solo nombre, su inicial. */
export function iniciales(nombre: string): string {
  const palabras = nombre.trim().split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return '·';
  const primera = palabras[0]!;
  const ultima = palabras.length > 1 ? palabras[palabras.length - 1]! : '';
  return (primera.charAt(0) + ultima.charAt(0)).toUpperCase();
}

export function primerNombre(nombre: string): string {
  return nombre.trim().split(/\s+/)[0] ?? nombre;
}
