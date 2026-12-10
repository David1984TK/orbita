import { SinCirculoCompleto, useCirculoEnCurso } from '../componentes/CirculoEnCurso';
import { Cabecera, Marco } from '../componentes/Marco';
import { iniciales } from '../texto';

export function Grupo() {
  const r = useCirculoEnCurso();
  if (r.fase !== 'listo') return <SinCirculoCompleto r={r} />;
  const c = r.circulo;

  return (
    <Marco>
      <Cabecera sobretitulo={c.nombre} titulo="El grupo" />

      <section className="tarjeta" aria-labelledby="lista-t" style={{ padding: '8px 24px' }}>
        <h2 id="lista-t" className="solo-lector">
          Integrantes
        </h2>
        <ul className="lista">
          {c.participantes.map((p) => (
            <li key={p.id} style={{ minHeight: 64 }}>
              <span className={`avatar${p.esYo ? ' avatar-tuyo' : ''}`} aria-hidden="true">
                {iniciales(p.nombre)}
              </span>
              <span className="lista-texto">
                <span className="lista-principal">{p.esYo ? `${p.nombre} (tú)` : p.nombre}</span>
                <span className="lista-secundario">{p.esOrganizador ? 'Creó el círculo' : 'Integrante'}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
      <p className="nota" style={{ color: 'var(--texto-2)' }}>
        Aquí verás quién va al día y quién se atrasa cuando el círculo empiece a aportar. Los teléfonos y los montos de cada persona no se muestran a los demás.
      </p>
    </Marco>
  );
}
