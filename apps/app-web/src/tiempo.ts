const DIA_MS = 24 * 60 * 60 * 1000;

/** "Hoy", "Ayer" o "Hace 3 días", según el día del calendario de quien mira. */
export function cuandoFue(iso: string, ahora: Date = new Date()): string {
  const dia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dias = Math.round((dia(ahora) - dia(new Date(iso))) / DIA_MS);
  if (dias <= 0) return 'Hoy';
  if (dias === 1) return 'Ayer';
  return `Hace ${dias} días`;
}
