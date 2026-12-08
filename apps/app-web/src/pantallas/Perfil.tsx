import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatearTelefono, normalizarTelefono } from '@dominio/telefono';
import { Icono } from '../componentes/Icono';
import { Marco } from '../componentes/Marco';
import { circuloActual, confirmadores, yo } from '../datos/ejemplo';
import { estaInstalada } from '../plataforma';

const AVISOS = [
  { id: 'aporte', texto: 'Recordatorio un día antes de aportar' },
  { id: 'turno', texto: 'Cuando se acerca tu turno' },
  { id: 'atraso', texto: 'Cuando alguien del grupo se atrasa' },
];

export function Perfil() {
  const navegar = useNavigate();
  const [respaldo, setRespaldo] = useState(false);
  const [apagados, setApagados] = useState<Record<string, boolean>>({});
  const instalada = estaInstalada();

  return (
    <Marco>
      <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 18 }}>
        <span className="avatar avatar-tuyo" aria-hidden="true" style={{ flexBasis: 72, width: 72, height: 72, fontSize: 26 }}>
          {yo.iniciales}
        </span>
        <div style={{ flex: 1, minWidth: 200 }}>
          <h1 className="titulo">{yo.nombre}</h1>
          <p style={{ marginTop: 4, fontSize: 15, color: 'var(--texto-2)' }}>+52 {formatearTelefono(normalizarTelefono(yo.telefono))}</p>
        </div>
        <span className="chip chip-exito">
          <Icono nombre="palomita" tamano={16} grosor={2.4} />
          Identidad verificada
        </span>
      </header>

      <div className="fila" style={{ alignItems: 'flex-start' }}>
        <section className="tarjeta" aria-labelledby="acceso-t" style={{ flex: '3 1 440px', padding: '24px 24px 8px' }}>
          <h2 id="acceso-t" className="subtitulo">
            Tu acceso
          </h2>
          <p style={{ margin: '4px 0 6px', fontSize: 14, lineHeight: 1.45, color: 'var(--texto-2)' }}>Tu llave vive en este teléfono. Así te aseguras de no perderla.</p>
          <ul className="lista">
            <li style={{ minHeight: 72 }}>
              <span className="cuadro-icono" aria-hidden="true">
                <Icono nombre="rostro" />
              </span>
              <span className="lista-texto">
                <span className="lista-principal">Llave en este teléfono</span>
                <span className="lista-secundario">Creada el 7 de diciembre</span>
              </span>
              <span className="chip chip-exito">Activa</span>
            </li>
            <li style={{ minHeight: 72 }}>
              <span className="cuadro-icono" aria-hidden="true">
                <Icono nombre="agregarInicio" />
              </span>
              <span className="lista-texto">
                <span className="lista-principal">Órbita en tu pantalla de inicio</span>
                <span className="lista-secundario">Evita que el navegador borre tu llave</span>
              </span>
              {instalada ? (
                <span className="chip chip-exito">Agregada</span>
              ) : (
                <Link to="/" className="chip chip-cobalto">
                  Agregar
                </Link>
              )}
            </li>
            <li style={{ minHeight: 72, flexWrap: 'wrap' }}>
              <span className="cuadro-icono cuadro-icono-precaucion" aria-hidden="true">
                <Icono nombre="llave" />
              </span>
              <span className="lista-texto" style={{ minWidth: 180 }}>
                <span className="lista-principal">Llave de respaldo</span>
                <span className="lista-secundario">{respaldo ? 'Guardada en tu gestor de contraseñas' : 'Por si borras los datos del navegador'}</span>
              </span>
              {respaldo ? (
                <span className="chip chip-exito">Lista</span>
              ) : (
                <button type="button" className="boton boton-primario" style={{ height: 40, fontSize: 15 }} onClick={() => setRespaldo(true)}>
                  Agregar
                </button>
              )}
            </li>
            <li style={{ minHeight: 72 }}>
              <span className="cuadro-icono" aria-hidden="true">
                <Icono nombre="grupo" />
              </span>
              <span className="lista-texto">
                <span className="lista-principal">Recuperar con tu grupo</span>
                <span className="lista-secundario">
                  2 de {confirmadores.length} personas de {circuloActual.nombre} confirman que eres tú
                </span>
              </span>
              <span className="chip chip-exito">Activa</span>
            </li>
          </ul>
        </section>

        <div style={{ flex: '2 1 300px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="tarjeta" aria-labelledby="cobros-t" style={{ padding: 24 }}>
            <h2 id="cobros-t" className="subtitulo" style={{ marginBottom: 12 }}>
              Dónde recibes
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span className="lista-texto">
                <span className="lista-principal">CLABE terminación {yo.clabeTerminacion}</span>
                <span className="lista-secundario">Ahí llega el bote cuando te toca</span>
              </span>
              <button type="button" className="boton boton-texto" style={{ padding: 0 }}>
                Cambiar
              </button>
            </div>
          </section>

          <section className="tarjeta" aria-labelledby="avisos-t" style={{ padding: '24px 24px 8px' }}>
            <h2 id="avisos-t" className="subtitulo" style={{ marginBottom: 4 }}>
              Avisos por WhatsApp
            </h2>
            <ul className="lista">
              {AVISOS.map((a) => {
                const prendido = !apagados[a.id];
                return (
                  <li key={a.id}>
                    <span id={`aviso-${a.id}`} style={{ flex: 1, fontSize: 15, lineHeight: 1.35 }}>
                      {a.texto}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      className="interruptor"
                      aria-checked={prendido}
                      aria-labelledby={`aviso-${a.id}`}
                      onClick={() => setApagados((s) => ({ ...s, [a.id]: prendido }))}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>

      <div className="tarjeta" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '16px 24px' }}>
        <span style={{ fontSize: 14, color: 'var(--texto-2)' }}>Si cierras la sesión, tu llave se queda guardada en este teléfono.</span>
        <button type="button" className="boton boton-peligro" onClick={() => navegar('/entrar')}>
          Cerrar sesión en este navegador
        </button>
      </div>
    </Marco>
  );
}
