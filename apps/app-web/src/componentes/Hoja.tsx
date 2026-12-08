// Hoja de vidrio que flota sobre la vista (en el teléfono sube desde abajo).
// Usa <dialog> nativo: el navegador atrapa el foco, Escape la cierra y lo de
// atrás queda inerte para el lector de pantalla.

import { useEffect, useRef, type ReactNode } from 'react';
import { Icono } from './Icono';

type Props = {
  titulo: string;
  subtitulo?: string;
  onCerrar: () => void;
  /** Ocultar el título visible (por ejemplo, en una pantalla de éxito). */
  sinCabecera?: boolean;
  children: ReactNode;
};

export function Hoja({ titulo, subtitulo, onCerrar, sinCabecera = false, children }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialogo.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);

  return (
    <dialog
      ref={dialogo}
      className="velo-dialogo"
      aria-labelledby="hoja-titulo"
      onCancel={(e) => {
        e.preventDefault();
        onCerrar();
      }}
    >
      <div
        className="velo"
        onClick={(e) => {
          if (e.target === e.currentTarget) onCerrar();
        }}
      >
        <section className="hoja">
          {sinCabecera ? (
            <h2 id="hoja-titulo" className="solo-lector">
              {titulo}
            </h2>
          ) : (
            <div className="hoja-cabecera">
              <div>
                <h2 id="hoja-titulo" style={{ fontSize: 22, fontWeight: 700 }}>
                  {titulo}
                </h2>
                {subtitulo && <p style={{ marginTop: 2, fontSize: 15, color: 'var(--texto-2)' }}>{subtitulo}</p>}
              </div>
              <button type="button" className="boton boton-redondo vidrio" aria-label="Cerrar" onClick={onCerrar}>
                <Icono nombre="cerrar" tamano={18} grosor={2.2} />
              </button>
            </div>
          )}
          {children}
        </section>
      </div>
    </dialog>
  );
}
