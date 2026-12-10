import { Link } from 'react-router-dom';
import { Icono } from '../componentes/Icono';
import { Cabecera, Marco } from '../componentes/Marco';
import { Cargando, Vacio } from '../componentes/Estados';
import { pesos } from '../dinero';
import { useSesion } from '../sesion';

export function Circulos() {
  const { circulos: todos } = useSesion();
  const circulos = todos?.filter((c) => c.estado !== 'cancelado') ?? null;
  const llenos = circulos?.filter((c) => c.estado === 'completo') ?? [];
  const formando = circulos?.filter((c) => c.estado === 'formando') ?? [];

  return (
    <Marco>
      <Cabecera
        sobretitulo={circulos ? `${circulos.length} ${circulos.length === 1 ? 'círculo' : 'círculos'}` : undefined}
        titulo="Mis círculos"
        acciones={
          <Link to="/circulos/nuevo" className="boton boton-primario" style={{ height: 48, fontSize: 16 }}>
            <Icono nombre="mas" tamano={20} grosor={2} />
            Nuevo círculo
          </Link>
        }
      />

      {circulos === null && <Cargando />}

      {circulos?.length === 0 && (
        <Vacio titulo="Todavía no tienes círculos" accion={{ a: '/circulos/nuevo', texto: 'Crear mi primer círculo' }}>
          <p>Crea uno, elige cuánto aporta cada quien y mándales el enlace por WhatsApp. También puedes entrar al de alguien más con el enlace que te manden.</p>
        </Vacio>
      )}

      {llenos.length > 0 && (
        <section aria-labelledby="llenos-t" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 id="llenos-t" className="encabezado-seccion">
            Completos
          </h2>
          <div className="rejilla" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
            {llenos.map((c) => (
              <Link key={c.id} to="/" className="tarjeta-enlace" style={{ gap: 16 }}>
                <div style={{ minWidth: 0 }}>
                  <p style={{ fontSize: 20, fontWeight: 700 }}>{c.nombre}</p>
                  <p style={{ marginTop: 2, fontSize: 14, color: 'var(--texto-2)' }}>
                    {c.integrantes} personas · {pesos(c.cuotaSemanal)} cada semana
                  </p>
                </div>
                <div>
                  <span className="chip chip-exito">Ya entraron todos</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {formando.length > 0 && (
        <section aria-labelledby="llenando-t" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 id="llenando-t" className="encabezado-seccion">
            Se están llenando
          </h2>
          <div className="rejilla" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
            {formando.map((c) => (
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
                      Faltan {c.integrantes - c.entraron} de {c.integrantes} · {pesos(c.cuotaSemanal)} cada semana
                    </p>
                  </div>
                </div>
                <div>
                  <span className="chip chip-neutro">En formación</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </Marco>
  );
}
