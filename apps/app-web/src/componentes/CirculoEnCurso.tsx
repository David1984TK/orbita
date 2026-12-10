// Las pantallas de dinero (Mi círculo, Tu turno, El grupo) trabajan sobre un
// círculo que ya está lleno. Este gancho elige cuál y dice qué mostrar si no hay.

import type { ReactNode } from 'react';
import { api, type DetalleDeCirculo } from '../api';
import { useCarga } from '../hooks/useCarga';
import { useSesion } from '../sesion';
import { Cargando, ErrorDeCarga, Vacio } from './Estados';
import { Marco } from './Marco';

type Resultado =
  | { fase: 'cargando' }
  | { fase: 'error'; contenido: ReactNode }
  | { fase: 'sin_circulos' }
  | { fase: 'solo_formando'; id: string; nombre: string }
  | { fase: 'listo'; circulo: DetalleDeCirculo };

/** El círculo completo más reciente, con su detalle. */
export function useCirculoEnCurso(): Resultado {
  const { circulos } = useSesion();
  const completo = circulos?.find((c) => c.estado === 'completo');
  const id = completo?.id ?? null;
  const { datos, error, recargar } = useCarga(() => (id ? api.circulo(id) : Promise.resolve(null)), [id]);

  if (circulos === null) return { fase: 'cargando' };
  if (!completo) {
    const formando = circulos.find((c) => c.estado === 'formando');
    return formando ? { fase: 'solo_formando', id: formando.id, nombre: formando.nombre } : { fase: 'sin_circulos' };
  }
  if (error) return { fase: 'error', contenido: <ErrorDeCarga error={error} onReintentar={() => void recargar()} /> };
  if (!datos) return { fase: 'cargando' };
  return { fase: 'listo', circulo: datos };
}

/** Lo que se muestra cuando todavía no hay un círculo completo. `null` si sí lo hay. */
export function SinCirculoCompleto({ r }: { r: Resultado }) {
  if (r.fase === 'listo') return null;
  return (
    <Marco>
      {r.fase === 'cargando' && <Cargando />}
      {r.fase === 'error' && r.contenido}
      {r.fase === 'sin_circulos' && (
        <Vacio titulo="Todavía no tienes un círculo" accion={{ a: '/circulos/nuevo', texto: 'Crear un círculo' }}>
          <p>Crea uno y mándales el enlace por WhatsApp, o entra al de alguien más con el enlace que te manden.</p>
        </Vacio>
      )}
      {r.fase === 'solo_formando' && (
        <Vacio titulo={`${r.nombre} se está llenando`} accion={{ a: `/circulos/${r.id}`, texto: 'Ver quién falta' }}>
          <p>Esta sección se activa cuando entran todas las personas del círculo.</p>
        </Vacio>
      )}
    </Marco>
  );
}
