import { Icono } from '../componentes/Icono';
import { Cabecera, Marco } from '../componentes/Marco';
import { Medidor } from '../componentes/Rueda';
import { historial as h } from '../datos/ejemplo';
import { pesos } from '../dinero';

export function Historial() {
  return (
    <Marco>
      <Cabecera sobretitulo="Lo que has hecho en Órbita" titulo="Mi historial" />

      <section className="tarjeta" aria-labelledby="nivel-t" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 36 }}>
        <Medidor valor={h.puntaje} maximo={h.puntajeMaximo} />
        <div style={{ flex: '1 1 280px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="chip chip-cobalto" style={{ alignSelf: 'flex-start' }}>
            Tu nivel
          </span>
          <h2 id="nivel-t" style={{ fontSize: 28, fontWeight: 700 }}>
            {h.nivel.nombre}
          </h2>
          <p style={{ fontSize: 16, lineHeight: 1.5, color: 'var(--texto-3)' }}>En tus próximos círculos puedes cobrar desde el turno {h.nivel.cobraDesdeTurno}.</p>
          <p style={{ fontSize: 16, lineHeight: 1.5, color: 'var(--texto-3)' }}>
            Sigue pagando a tiempo para llegar a <strong style={{ color: 'var(--tinta)' }}>{h.siguienteNivel.nombre}</strong> y cobrar desde el turno{' '}
            {h.siguienteNivel.cobraDesdeTurno}.
          </p>
        </div>
      </section>

      <div className="rejilla" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <div className="dato">
          <p className="dato-etiqueta">Pagos a tiempo</p>
          <p className="dato-valor">
            {h.pagosATiempo} de {h.pagosTotales}
          </p>
        </div>
        <div className="dato">
          <p className="dato-etiqueta">Círculos completados</p>
          <p className="dato-valor">{h.circulosCompletados}</p>
        </div>
        <div className="dato">
          <p className="dato-etiqueta">Has ahorrado</p>
          <p className="dato-valor">{pesos(h.ahorrado)}</p>
        </div>
      </div>

      <div className="fila">
        <section className="tarjeta" aria-labelledby="desbloquea-t" style={{ flex: '1 1 360px', padding: '24px 24px 8px' }}>
          <h2 id="desbloquea-t" className="subtitulo" style={{ marginBottom: 6 }}>
            Lo que desbloqueas
          </h2>
          <ul className="lista">
            <li style={{ minHeight: 64 }}>
              <span className="numero-paso numero-paso-solido" aria-hidden="true">
                <Icono nombre="palomita" tamano={18} grosor={2.4} />
              </span>
              <span className="lista-texto">
                <span className="lista-principal">{h.nivel.nombre}</span>
                <span className="lista-secundario">Cobras desde el turno {h.nivel.cobraDesdeTurno}</span>
              </span>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--cobalto)' }}>Tu nivel</span>
            </li>
            <li style={{ minHeight: 64 }}>
              <span className="numero-paso" aria-hidden="true" style={{ background: 'transparent', border: '2px dashed #A9AFC2' }} />
              <span className="lista-texto">
                <span className="lista-principal">{h.siguienteNivel.nombre}</span>
                <span className="lista-secundario">Cobras desde el turno {h.siguienteNivel.cobraDesdeTurno}</span>
              </span>
              <span style={{ fontSize: 13, color: 'var(--texto-2)' }}>Siguiente</span>
            </li>
          </ul>
        </section>
        <section className="tarjeta" aria-labelledby="contigo-t" style={{ flex: '1 1 300px', padding: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 id="contigo-t" className="subtitulo">
            Es tuyo
          </h2>
          <p style={{ fontSize: 15, lineHeight: 1.5, color: 'var(--texto-3)' }}>
            Tu historial queda registrado y nadie lo puede borrar. Más adelante podrás compartirlo para pedir un crédito, solo si tú lo autorizas.
          </p>
          <div style={{ flex: 1 }} />
          <span className="chip chip-neutro" style={{ alignSelf: 'flex-start' }}>
            Próximamente
          </span>
        </section>
      </div>
    </Marco>
  );
}
