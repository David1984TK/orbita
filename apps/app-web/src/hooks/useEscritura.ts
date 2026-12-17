import { useCallback, useRef, useState } from 'react';
import { estaCerrado, leerCirculo } from '../stellar/circulo';
import { ErrorDeOrbita, traducirError } from '../stellar/errores';

/** Una escritura al contrato: dice si se está enviando y deja el error ya traducido. Ignora una segunda llamada mientras hay una en curso. */
export function useEscritura() {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const enCurso = useRef(false);

  const ejecutar = useCallback(async <T,>(accion: () => Promise<T>): Promise<T | null> => {
    if (enCurso.current) return null;
    enCurso.current = true;
    setError(null);
    setEnviando(true);
    try {
      return await accion();
    } catch (e) {
      setError(traducirError(e).message);
      return null;
    } finally {
      enCurso.current = false;
      setEnviando(false);
    }
  }, []);

  return { enviando, error, ejecutar, limpiar: () => setError(null) };
}

/**
 * Relee el círculo justo antes de escribir. Si la ronda o el estado ya no son los
 * que se mostraban, lanza un aviso (no se envía nada). Devuelve la ronda releída (base cero).
 */
export async function exigirMismaRonda(id: number, mostrado: { rondaBase: number; estado: string }): Promise<number> {
  const c = await leerCirculo(id);
  if (c.estado !== mostrado.estado || c.ronda !== mostrado.rondaBase) {
    throw new ErrorDeOrbita('RondaCambio', 'La ronda ya avanzó, revisa de nuevo.');
  }
  return c.ronda;
}

/** Relee si la parte ya se cerró; si es así lanza un aviso y no se envía nada. */
export async function exigirNoCerrado(id: number, direccion: string): Promise<void> {
  if (await estaCerrado(id, direccion)) throw new ErrorDeOrbita('YaCerrado', 'Esa garantía ya se había recuperado. Actualizamos la pantalla.');
}
