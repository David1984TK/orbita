// Las pantallas de dinero (Mi círculo, Tu turno, El grupo, Mi historial) trabajan
// sobre un círculo que ya está lleno Y ya vive en la red. Este gancho elige cuál
// y dice qué mostrar si no hay.

import type { ReactNode } from 'react';
import { api, type DetalleDeCirculo } from '../api';
import { useCarga } from '../hooks/useCarga';
import { useCirculoEnRed, type ModeloEnRed } from '../hooks/useCirculoEnRed';
import { useSesion } from '../sesion';
import { Cargando, ErrorDeCarga, Vacio } from './Estados';
import { Marco } from './Marco';

type Resultado =
  | { fase: 'cargando' }
  | { fase: 'error'; contenido: ReactNode }
  | { fase: 'sin_circulos' }
  | { fase: 'solo_formando'; id: string; nombre: string }
  | { fase: 'listo'; circulo: DetalleDeCirculo; modelo: ModeloEnRed; recargar: () => Promise<void> };

/** El círculo completo más reciente (el que ya tiene gemelo en la red), con su detalle y lo que dice el contrato. */
export function useCirculoEnCurso(opciones: { historial?: boolean } = {}): Resultado {
  const { circulos } = useSesion();
  const completo = circulos?.find((c) => c.estado === 'completo' && c.circuloEnRed !== null) ?? circulos?.find((c) => c.estado === 'completo');
  const id = completo?.id ?? null;
  const { datos, error, recargar } = useCarga(() => (id ? api.circulo(id) : Promise.resolve(null)), [id]);
  const enRed = useCirculoEnRed(datos?.circuloEnRed != null ? datos : null, opciones);

  if (circulos === null) return { fase: 'cargando' };
  if (!completo) {
    const formando = circulos.find((c) => c.estado === 'formando');
    return formando ? { fase: 'solo_formando', id: formando.id, nombre: formando.nombre } : { fase: 'sin_circulos' };
  }
  if (error) return { fase: 'error', contenido: <ErrorDeCarga error={error} onReintentar={() => void recargar()} /> };
  if (!datos) return { fase: 'cargando' };
  // El completo del servidor aún no está en la red: se termina de armar en la pantalla de formación.
  if (datos.circuloEnRed === null) return { fase: 'solo_formando', id: datos.id, nombre: datos.nombre };
  if (enRed.error && !enRed.modelo) {
    return { fase: 'error', contenido: <ErrorDeCarga error={enRed.error} onReintentar={() => void enRed.recargar()} /> };
  }
  if (!enRed.modelo) return { fase: 'cargando' };
  if (enRed.modelo.estado === 'Formando') return { fase: 'solo_formando', id: datos.id, nombre: datos.nombre };
  return { fase: 'listo', circulo: datos, modelo: enRed.modelo, recargar: enRed.recargar };
}

/** Lo que se muestra cuando todavía no hay un círculo en curso. `null` si sí lo hay. */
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
        <Vacio titulo={`${r.nombre}: falta que todos tomen su lugar`} accion={{ a: `/circulos/${r.id}`, texto: 'Ver quién falta' }}>
          <p>Esta sección se activa cuando todas las personas del círculo ya tomaron su lugar en la rueda.</p>
        </Vacio>
      )}
    </Marco>
  );
}
