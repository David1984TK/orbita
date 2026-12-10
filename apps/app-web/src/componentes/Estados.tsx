// Los tres estados que toda pantalla con datos reales necesita: cargando, error
// y vacío. Ninguno inventa información: dicen lo que pasa.

import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { ErrorApi } from '../api';
import { Fondo } from './Marca';

export function Cargando({ pantalla = false, texto = 'Cargando…' }: { pantalla?: boolean; texto?: string }) {
  const contenido = (
    <div className="cargando" role="status" aria-live="polite">
      <span className="giro" aria-hidden="true" />
      {texto}
    </div>
  );
  if (!pantalla) return contenido;
  return (
    <>
      <Fondo />
      <div className="pagina-suelta" style={{ justifyContent: 'center' }}>
        {contenido}
      </div>
    </>
  );
}

export function ErrorDeCarga({ error, onReintentar }: { error: ErrorApi; onReintentar?: () => void }) {
  return (
    <div className="tarjeta estado-vacio" role="alert">
      <h2 className="subtitulo">No pudimos cargar esto</h2>
      <p className="nota" style={{ fontSize: 15 }}>
        {error.mensaje}
      </p>
      {onReintentar && (
        <button type="button" className="boton boton-primario" onClick={onReintentar}>
          Intentar de nuevo
        </button>
      )}
    </div>
  );
}

type VacioProps = {
  titulo: string;
  children: ReactNode;
  accion?: { a: string; texto: string };
};

/** Cuando no hay nada que mostrar todavía (y se dice por qué). */
export function Vacio({ titulo, children, accion }: VacioProps) {
  return (
    <section className="tarjeta estado-vacio" aria-labelledby="vacio-t">
      <h2 id="vacio-t" className="subtitulo" style={{ fontSize: 22 }}>
        {titulo}
      </h2>
      <div className="nota" style={{ fontSize: 16, maxWidth: 520 }}>
        {children}
      </div>
      {accion && (
        <Link to={accion.a} className="boton boton-primario">
          {accion.texto}
        </Link>
      )}
    </section>
  );
}
