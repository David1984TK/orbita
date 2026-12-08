import { Link } from 'react-router-dom';
import { Icono } from '../componentes/Icono';
import { Cabecera, Marco } from '../componentes/Marco';
import { RuedaChica } from '../componentes/Rueda';
import { circuloActual, misCirculos } from '../datos/ejemplo';
import { pesos } from '../dinero';

const totales = misCirculos.enCurso.length + misCirculos.formando.length;

export function Circulos() {
  return (
    <Marco>
      <Cabecera
        sobretitulo={`${totales} círculos`}
        titulo="Mis círculos"
        acciones={
          <Link to="/circulos/nuevo" className="boton boton-primario" style={{ height: 48, fontSize: 16 }}>
            <Icono nombre="mas" tamano={20} grosor={2} />
            Nuevo círculo
          </Link>
        }
      />

      <section aria-labelledby="curso-t" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 id="curso-t" className="encabezado-seccion">
          En curso
        </h2>
        <div className="rejilla" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
          {misCirculos.enCurso.map((c) => {
            const actual = c.id === circuloActual.id;
            return (
              <Link key={c.id} to="/" aria-current={actual ? 'true' : undefined} className="tarjeta-enlace" style={{ gap: 16, boxShadow: actual ? '0 0 0 2px var(--cobalto)' : undefined }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <RuedaChica semanas={c.semanas} actual={c.semana} miTurno={c.miTurno} />
                  <div style={{ minWidth: 0 }}>
                    <p style={{ fontSize: 20, fontWeight: 700 }}>{c.nombre}</p>
                    <p style={{ marginTop: 2, fontSize: 14, color: 'var(--texto-2)' }}>
                      Semana {c.semana} de {c.semanas} · {pesos(c.cuota)} cada semana
                    </p>
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <span className={`chip chip-${c.estado.tono}`}>{c.estado.texto}</span>
                  {actual && <span className="chip chip-cobalto">El que estás viendo</span>}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="llenando-t" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 id="llenando-t" className="encabezado-seccion">
          Se están llenando
        </h2>
        <div className="rejilla" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
          {misCirculos.formando.map((c) => (
            <Link key={c.id} to={`/circulos/${c.id}`} className="tarjeta-enlace" style={{ gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <span
                  aria-hidden="true"
                  style={{ flex: '0 0 64px', height: 64, borderRadius: '50%', border: '3px dashed #A9AFC2', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, fontWeight: 700, color: 'var(--texto-3)' }}
                >
                  {c.entraron}/{c.integrantes}
                </span>
                <div style={{ minWidth: 0 }}>
                  <p style={{ fontSize: 20, fontWeight: 700 }}>{c.nombre}</p>
                  <p style={{ marginTop: 2, fontSize: 14, color: 'var(--texto-2)' }}>
                    Faltan {c.integrantes - c.entraron} de {c.integrantes} · {pesos(c.cuota)} cada semana
                  </p>
                </div>
              </div>
              <div>
                <span className="chip chip-neutro">En formación</span>
              </div>
            </Link>
          ))}
          <Link
            to="/circulos/nuevo"
            className="boton"
            style={{ minHeight: 152, borderRadius: 24, border: '2px dashed rgba(47,75,216,0.35)', color: 'var(--cobalto)', fontSize: 16 }}
          >
            <Icono nombre="mas" grosor={2} />
            Crear otro círculo
          </Link>
        </div>
      </section>
    </Marco>
  );
}
