import { unidadesAPesos } from './stellar/red';

/** Unidades mínimas del contrato -> "$1,200" (o "$600.50" si trae centavos). Sin pasar por `Number`. */
export function pesosDeUnidades(unidades: bigint): string {
  const texto = unidadesAPesos(unidades);
  const negativo = texto.startsWith('-');
  const [enteros, fraccion] = (negativo ? texto.slice(1) : texto).split('.');
  const conComas = enteros.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const centavos = fraccion === undefined ? '' : `.${fraccion.length < 2 ? fraccion.padEnd(2, '0') : fraccion}`;
  return `${negativo ? '−' : ''}$${conComas}${centavos}`;
}

/** Fecha límite (segundos Unix) -> "viernes 20 de diciembre". */
export function fechaLimite(segundos: number): string {
  return new Date(segundos * 1000).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
}
