import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatearTelefono, normalizarTelefono } from '@dominio/telefono';
import { api, ErrorApi, type Avisos } from '../api';
import { Icono } from '../componentes/Icono';
import { Marco } from '../componentes/Marco';
import { estaInstalada } from '../plataforma';
import { iniciales } from '../texto';
import { useCuenta, useSesion } from '../sesion';

const AVISOS: { id: keyof Avisos; texto: string }[] = [
  { id: 'recordatorioAporte', texto: 'Recordatorio un día antes de aportar' },
  { id: 'cercaMiTurno', texto: 'Cuando se acerca tu turno' },
  { id: 'atrasoDelGrupo', texto: 'Cuando alguien del grupo se atrasa' },
];

export function Perfil() {
  const navegar = useNavigate();
  const cuenta = useCuenta();
  const { actualizarCuenta, salir } = useSesion();
  const [error, setError] = useState<string | null>(null);
  const [borrando, setBorrando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const instalada = estaInstalada();
  const nombre = cuenta.nombre ?? '';

  const cambiarAviso = async (id: keyof Avisos) => {
    setError(null);
    const anterior = cuenta;
    // Se ve el cambio al instante; si el servidor no lo acepta, se regresa.
    actualizarCuenta({ ...cuenta, avisos: { ...cuenta.avisos, [id]: !cuenta.avisos[id] } });
    try {
      actualizarCuenta(await api.guardarAvisos({ [id]: !anterior.avisos[id] }));
    } catch (e) {
      actualizarCuenta(anterior);
      setError(e instanceof ErrorApi ? e.mensaje : 'No pudimos guardar el cambio.');
    }
  };

  const cerrarSesion = async () => {
    await salir();
    navegar('/entrar', { replace: true });
  };

  const eliminar = async () => {
    setError(null);
    setBorrando(true);
    try {
      await api.eliminarCuenta();
      await salir().catch(() => undefined);
      navegar('/entrar', { replace: true });
    } catch (e) {
      setBorrando(false);
      setError(e instanceof ErrorApi ? e.mensaje : 'No pudimos eliminar tu cuenta. Intenta de nuevo.');
    }
  };

  return (
    <Marco>
      <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 18 }}>
        <span className="avatar avatar-tuyo" aria-hidden="true" style={{ flexBasis: 72, width: 72, height: 72, fontSize: 26 }}>
          {iniciales(nombre)}
        </span>
        <div style={{ flex: 1, minWidth: 200 }}>
          <h1 className="titulo">{nombre}</h1>
          <p style={{ marginTop: 4, fontSize: 15, color: 'var(--texto-2)' }}>+52 {formatearTelefono(normalizarTelefono(cuenta.telefono))}</p>
        </div>
        <span className="chip chip-exito">
          <Icono nombre="palomita" tamano={16} grosor={2.4} />
          Teléfono verificado
        </span>
      </header>

      <div className="fila" style={{ alignItems: 'flex-start' }}>
        <section className="tarjeta" aria-labelledby="avisos-t" style={{ flex: '3 1 440px', padding: '24px 24px 8px' }}>
          <h2 id="avisos-t" className="subtitulo" style={{ marginBottom: 4 }}>
            Avisos por WhatsApp
          </h2>
          <p style={{ margin: '4px 0 6px', fontSize: 14, lineHeight: 1.45, color: 'var(--texto-2)' }}>Elige cuáles quieres recibir. Los mandamos cuando tus círculos empiecen a aportar.</p>
          <ul className="lista">
            {AVISOS.map((a) => (
              <li key={a.id}>
                <span id={`aviso-${a.id}`} style={{ flex: 1, fontSize: 15, lineHeight: 1.35 }}>
                  {a.texto}
                </span>
                <button type="button" role="switch" className="interruptor" aria-checked={cuenta.avisos[a.id]} aria-labelledby={`aviso-${a.id}`} onClick={() => void cambiarAviso(a.id)} />
              </li>
            ))}
          </ul>
        </section>

        <section className="tarjeta" aria-labelledby="inicio-t" style={{ flex: '2 1 300px', padding: 24 }}>
          <h2 id="inicio-t" className="subtitulo" style={{ marginBottom: 12 }}>
            En tu pantalla de inicio
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className="cuadro-icono" aria-hidden="true">
              <Icono nombre="agregarInicio" />
            </span>
            <span className="lista-texto">
              <span className="lista-principal">Órbita como app</span>
              <span className="lista-secundario">Se abre sin barras del navegador</span>
            </span>
            {instalada ? (
              <span className="chip chip-exito">Agregada</span>
            ) : (
              <Link to="/" className="chip chip-cobalto">
                Cómo
              </Link>
            )}
          </div>
        </section>
      </div>

      {error && (
        <p role="alert" className="campo-ayuda" style={{ fontSize: 14 }}>
          {error}
        </p>
      )}

      <div className="tarjeta" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '16px 24px' }}>
        <span style={{ fontSize: 14, color: 'var(--texto-2)' }}>Para volver a entrar necesitarás un código por WhatsApp.</span>
        <button type="button" className="boton boton-peligro" onClick={() => void cerrarSesion()}>
          Cerrar sesión en este navegador
        </button>
      </div>

      <section className="tarjeta" aria-labelledby="borrar-t" style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '20px 24px' }}>
        <h2 id="borrar-t" className="subtitulo" style={{ fontSize: 18 }}>
          Eliminar mi cuenta
        </h2>
        <p style={{ fontSize: 14, lineHeight: 1.45, color: 'var(--texto-2)' }}>
          Borramos tu nombre y tu teléfono y cerramos tus sesiones. Los círculos que creaste y aún se están llenando se cancelan, y sales de los demás. No se puede deshacer.
        </p>
        {confirmando ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="boton boton-texto" onClick={() => setConfirmando(false)} disabled={borrando}>
              No, conservarla
            </button>
            <button type="button" className="boton boton-peligro" onClick={() => void eliminar()} disabled={borrando} aria-busy={borrando}>
              {borrando ? 'Eliminando…' : 'Sí, eliminar mi cuenta'}
            </button>
          </div>
        ) : (
          <button type="button" className="boton boton-peligro" style={{ alignSelf: 'flex-start', padding: 0 }} onClick={() => setConfirmando(true)}>
            Eliminar mi cuenta
          </button>
        )}
      </section>
    </Marco>
  );
}
