import { useState } from 'react';
import { Cabecera, Marco } from '../componentes/Marco';
import { circuloActual as c, personas, resumenDelGrupo } from '../datos/ejemplo';

type Filtro = 'todos' | 'dia' | 'atraso';

const filtros: { id: Filtro; texto: string }[] = [
  { id: 'todos', texto: 'Todos' },
  { id: 'dia', texto: 'Al día' },
  { id: 'atraso', texto: 'Con atraso' },
];

function detalleDeTurno(turno: number, esYo = false): string {
  if (esYo) return `Turno ${turno} · faltan ${turno - c.semanaActual} semanas`;
  if (turno < c.semanaActual) return `Turno ${turno} · ya cobró`;
  if (turno === c.semanaActual) return `Turno ${turno} · recibe esta semana`;
  return `Turno ${turno}`;
}

export function Grupo() {
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const visibles = personas.filter((p) => (filtro === 'todos' ? true : filtro === 'atraso' ? p.diasDeAtraso > 0 : p.diasDeAtraso === 0));

  return (
    <Marco>
      <Cabecera
        sobretitulo={`${c.nombre} · semana ${c.semanaActual} de ${c.integrantes}`}
        titulo="El grupo"
        acciones={
          <div className="segmentado segmentado-pildora vidrio" role="radiogroup" aria-label="Mostrar" style={{ background: 'var(--vidrio)' }}>
            {filtros.map((f) => (
              <button key={f.id} type="button" role="radio" aria-checked={filtro === f.id} onClick={() => setFiltro(f.id)}>
                {f.texto}
              </button>
            ))}
          </div>
        }
      />

      <div className="rejilla" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
        <div className="dato">
          <p className="dato-etiqueta">Al día</p>
          <p className="dato-valor" style={{ color: 'var(--al-dia-texto)' }}>
            {resumenDelGrupo.alDia}
          </p>
        </div>
        <div className="dato">
          <p className="dato-etiqueta">Con atraso</p>
          <p className="dato-valor" style={{ color: 'var(--atraso-texto)' }}>
            {resumenDelGrupo.conAtraso}
          </p>
        </div>
        <div className="dato">
          <p className="dato-etiqueta">Ya cobraron</p>
          <p className="dato-valor">
            {c.semanaActual - 1} de {c.integrantes}
          </p>
        </div>
      </div>

      <section className="tarjeta" aria-labelledby="lista-t" style={{ padding: '8px 24px' }}>
        <h2 id="lista-t" className="solo-lector">
          Integrantes
        </h2>
        <ul className="lista" aria-live="polite">
          {visibles.map((p) => (
            <li key={p.nombre} style={{ minHeight: 64 }}>
              <span className={`avatar${p.esYo ? ' avatar-tuyo' : ''}`} aria-hidden="true" style={p.esYo ? { fontSize: 13 } : undefined}>
                {p.iniciales}
              </span>
              <span className="lista-texto">
                <span className="lista-principal">{p.nombre}</span>
                <span className="lista-secundario">{detalleDeTurno(p.turno, p.esYo)}</span>
              </span>
              {p.diasDeAtraso > 0 ? (
                <span className="chip chip-atraso">
                  {p.diasDeAtraso} {p.diasDeAtraso === 1 ? 'día' : 'días'} tarde
                </span>
              ) : (
                <span className="chip chip-exito">Al día</span>
              )}
            </li>
          ))}
        </ul>
        {visibles.length === 0 && <p style={{ padding: '24px 0', fontSize: 15, color: 'var(--texto-2)', textAlign: 'center' }}>Nadie con atraso. Todo el grupo va al día.</p>}
      </section>
      <p className="nota" style={{ color: 'var(--texto-2)' }}>
        Solo ves si cada quien va al día. Los montos de cada persona no se muestran a los demás.
      </p>
    </Marco>
  );
}
