import { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorApi } from '../api';

type Estado<T> = { datos: T | null; error: ErrorApi | null; cargando: boolean };

/**
 * Carga algo del servidor cuando cambian las dependencias. `cada` (milisegundos)
 * vuelve a pedirlo en silencio mientras la pestaña esté a la vista, para ver
 * cómo se llena un círculo sin tener que recargar.
 */
export function useCarga<T>(cargar: () => Promise<T>, dependencias: readonly unknown[], cada?: number) {
  const [estado, setEstado] = useState<Estado<T>>({ datos: null, error: null, cargando: true });
  const funcion = useRef(cargar);
  funcion.current = cargar;
  const numero = useRef(0);

  const pedir = useCallback(async (enSilencio: boolean) => {
    const este = ++numero.current;
    if (!enSilencio) setEstado((e) => ({ ...e, error: null, cargando: true }));
    try {
      const datos = await funcion.current();
      if (este === numero.current) setEstado({ datos, error: null, cargando: false });
    } catch (e) {
      if (este !== numero.current) return;
      const error = e instanceof ErrorApi ? e : new ErrorApi(0, 'error', 'Algo salió mal. Intenta de nuevo.');
      // Un fallo al refrescar en silencio no borra lo que ya se estaba viendo.
      setEstado((anterior) => (enSilencio ? anterior : { datos: null, error, cargando: false }));
    }
  }, []);

  useEffect(() => {
    void pedir(false);
    return () => {
      numero.current += 1; // lo que llegue después de cambiar de pantalla se ignora
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencias);

  useEffect(() => {
    if (!cada) return;
    const t = window.setInterval(() => {
      if (document.visibilityState === 'visible') void pedir(true);
    }, cada);
    return () => window.clearInterval(t);
  }, [cada, pedir]);

  return { ...estado, recargar: () => pedir(false) };
}
