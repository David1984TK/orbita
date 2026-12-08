import { Link } from 'react-router-dom';
import { desgloseDeRetiro, PORCENTAJE_COMISION_ORBITA } from '@dominio/retiro';
import { Icono } from '../componentes/Icono';
import { Cabecera, Marco } from '../componentes/Marco';
import { circuloActual as c, yo } from '../datos/ejemplo';
import { pesos } from '../dinero';

export function Turno() {
  const retiro = desgloseDeRetiro(c.cuota * c.integrantes, 'pesos');
  const faltan = c.miTurno - c.semanaActual;
  const yaEsMiTurno = faltan <= 0;

  return (
    <Marco>
      <Cabecera sobretitulo={c.nombre} titulo="Tu turno" />

      <div className="fila">
        <section className="tarjeta" aria-labelledby="bote-t" style={{ flex: '1 1 380px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span className="cuadro-icono" aria-hidden="true" style={{ flexBasis: 52, width: 52, height: 52, borderRadius: 16, background: 'var(--ambar)', color: '#fff' }}>
              <Icono nombre="turno" tamano={26} grosor={2} />
            </span>
            <div>
              <h2 id="bote-t" style={{ fontSize: 20, fontWeight: 700 }}>
                Te toca la semana {c.miTurno}
              </h2>
              <p style={{ marginTop: 2, fontSize: 15, fontWeight: 600, color: 'var(--ambar-texto)' }}>
                {c.fechaDeMiTurno.replace(/^./, (l) => l.toUpperCase())} · faltan {faltan} semanas
              </p>
            </div>
          </div>
          <div>
            <p style={{ fontSize: 15, color: 'var(--texto-2)' }}>Recibes</p>
            <p style={{ marginTop: 2, fontSize: 56, fontWeight: 700, letterSpacing: '-0.03em' }}>{pesos(retiro.recibes, true)}</p>
          </div>
          <div style={{ display: 'flex', gap: 6 }} role="img" aria-label={`Van ${c.semanaActual} de las ${c.miTurno} semanas hasta tu turno`}>
            {Array.from({ length: c.miTurno }, (_, i) => (
              <span key={i} style={{ flex: 1, height: 8, borderRadius: 4, background: i < c.semanaActual ? 'var(--ambar)' : 'var(--linea)' }} />
            ))}
          </div>
          <p style={{ marginTop: -8, fontSize: 14, color: 'var(--texto-2)' }}>
            Van {c.semanaActual} de las {c.miTurno} semanas hasta tu turno.
          </p>
          <div style={{ flex: 1 }} />
          <button type="button" className="boton boton-primario" disabled={!yaEsMiTurno}>
            {yaEsMiTurno ? `Retirar ${pesos(retiro.recibes)}` : `Podrás retirar el ${c.fechaDeMiTurno}`}
          </button>
        </section>

        <section className="tarjeta" aria-labelledby="desglose-t" style={{ flex: '1 1 340px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 id="desglose-t" className="subtitulo">
            Así se calcula
          </h2>
          <dl className="desglose">
            <dt style={{ color: 'var(--tinta)' }}>
              Bote
              <small style={{ color: 'var(--texto-2)' }}>
                {c.integrantes} integrantes × {pesos(c.cuota)}
              </small>
            </dt>
            <dd>{pesos(retiro.bote, true)}</dd>
            <dt>Comisión de Órbita ({PORCENTAJE_COMISION_ORBITA}%)</dt>
            <dd>{pesos(-retiro.comisionOrbita, true)}</dd>
            <dt>Envío a tu banco</dt>
            <dd>{pesos(-retiro.comisionDeRetiro, true)}</dd>
            <dt className="desglose-total">Recibes</dt>
            <dd className="desglose-total">{pesos(retiro.recibes, true)}</dd>
          </dl>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 56, padding: '0 16px', borderRadius: 16, background: 'var(--gris)' }}>
            <span className="lista-texto">
              <span style={{ fontSize: 13, color: 'var(--texto-2)' }}>Llega a</span>
              <span style={{ fontSize: 15, fontWeight: 600 }}>Tu cuenta con CLABE terminación {yo.clabeTerminacion}</span>
            </span>
            <Link to="/perfil" style={{ padding: '12px 0', fontSize: 15, fontWeight: 600 }}>
              Cambiar
            </Link>
          </div>
          <p className="nota">Siempre ves las comisiones antes de confirmar, nunca después.</p>
        </section>
      </div>

      <section className="tarjeta" aria-labelledby="pasos-t">
        <h2 id="pasos-t" className="subtitulo" style={{ marginBottom: 16 }}>
          Cómo va a pasar
        </h2>
        <ol style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20 }}>
          {[
            `El ${c.fechaDeMiTurno} el círculo libera el bote para ti.`,
            'Confirmas el retiro con tu huella o tu rostro.',
            'El dinero llega a tu cuenta. Nadie más puede cobrarlo por ti.',
          ].map((texto, i) => (
            <li key={texto} style={{ display: 'flex', gap: 14 }}>
              <span className="numero-paso" aria-hidden="true">
                {i + 1}
              </span>
              <span style={{ fontSize: 15, lineHeight: 1.45 }}>{texto}</span>
            </li>
          ))}
        </ol>
      </section>
    </Marco>
  );
}
