import { SinCirculoCompleto, useCirculoEnCurso } from '../componentes/CirculoEnCurso';
import { Cabecera, Marco } from '../componentes/Marco';
import { iniciales } from '../texto';

export function Grupo() {
  const r = useCirculoEnCurso();
  if (r.fase !== 'listo') return <SinCirculoCompleto r={r} />;
  const c = r.circulo;
  const m = r.modelo;
  const activo = m.estado === 'Activo';

  return (
    <Marco>
      <Cabecera sobretitulo={c.nombre} titulo="El grupo" />

      <section className="tarjeta" aria-labelledby="lista-t" style={{ padding: '8px 24px' }}>
        <h2 id="lista-t" className="solo-lector">
          Integrantes
        </h2>
        <ul className="lista">
          {m.integrantes.map((p) => (
            <li key={p.direccion} style={{ minHeight: 64 }}>
              <span className={`avatar${p.esYo ? ' avatar-tuyo' : ''}`} aria-hidden="true">
                {iniciales(p.nombre)}
              </span>
              <span className="lista-texto">
                <span className="lista-principal">{p.esYo ? `${p.nombre} (tú)` : p.nombre}</span>
                <span className="lista-secundario">
                  Lugar {p.posicion} · cobra en la ronda {p.posicion}
                  {p.cobraAhora ? ' (esta ronda)' : ''}
                </span>
              </span>
              {activo ? (
                <span className={`chip ${p.aporto ? 'chip-exito' : 'chip-ambar'}`}>{p.aporto ? 'Aportó' : 'Pendiente'}</span>
              ) : (
                <span className="chip chip-exito">Cumplió</span>
              )}
            </li>
          ))}
        </ul>
      </section>
      <p className="nota" style={{ color: 'var(--texto-2)' }}>
        {activo ? `Ronda ${m.ronda} de ${m.rondas}: ` : ''}
        así va cada persona. Los correos y los montos de cada persona no se muestran a los demás.
      </p>
    </Marco>
  );
}
