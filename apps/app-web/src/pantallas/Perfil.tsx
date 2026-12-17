import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, ErrorApi, type Avisos } from '../api';
import { useBilletera } from '../billetera';
import { pesos } from '../dinero';
import { enlaceDeCuenta, enlaceDeTransaccion } from '../stellar/expert';
import { unidadesAPesos } from '../stellar/red';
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

type ResultadoDeGrifo = { tipo: 'exito'; hash: string; proximaEn: string } | { tipo: 'espera'; texto: string } | { tipo: 'error'; texto: string };

const horaDe = (iso: string) =>
  new Date(iso).toLocaleString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });

function CuentaDePruebas() {
  const { estado, saldo, pedirPesos, reintentar } = useBilletera();
  const [pidiendo, setPidiendo] = useState(false);
  const [resultado, setResultado] = useState<ResultadoDeGrifo | null>(null);
  if (estado.fase === 'no_disponible') return null;

  const pedir = async () => {
    setResultado(null);
    setPidiendo(true);
    try {
      const r = await pedirPesos();
      setResultado({ tipo: 'exito', hash: r.hash, proximaEn: r.proximaEn });
    } catch (e) {
      if (e instanceof ErrorApi && e.codigo === 'espera') {
        const cuando = e.detalle?.proximaEn;
        setResultado({ tipo: 'espera', texto: cuando ? `Ya pediste pesos de prueba hoy. Puedes pedir de nuevo el ${horaDe(cuando)}${horaDe(cuando).endsWith('.') ? '' : '.'}` : e.mensaje });
      } else if (e instanceof ErrorApi && e.codigo === 'sin_confirmar') {
        setResultado({ tipo: 'espera', texto: 'Aún no se confirma. Revisa tu saldo en unos minutos y no pidas de nuevo.' });
      } else {
        setResultado({ tipo: 'error', texto: e instanceof ErrorApi ? e.mensaje : 'No pudimos cargar los pesos de prueba. Intenta de nuevo.' });
      }
    } finally {
      setPidiendo(false);
    }
  };

  const monto = saldo === null ? null : Number(unidadesAPesos(saldo));
  return (
    <section className="tarjeta" aria-labelledby="pruebas-t" style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '20px 24px' }}>
      <h2 id="pruebas-t" className="subtitulo" style={{ fontSize: 18 }}>
        Tu cuenta de pruebas
      </h2>
      {estado.fase === 'preparando' && (
        <div className="cargando" role="status" aria-live="polite">
          <span className="giro" aria-hidden="true" />
          {estado.paso}…
        </div>
      )}
      {estado.fase === 'error' && (
        <>
          <p role="alert" className="campo-ayuda" style={{ fontSize: 14 }}>
            {estado.mensaje}
          </p>
          <button type="button" className="boton boton-primario" style={{ alignSelf: 'flex-start' }} onClick={reintentar}>
            Reintentar
          </button>
        </>
      )}
      {estado.fase === 'lista' && (
        <>
          <p style={{ fontSize: 14, color: 'var(--texto-2)' }}>
            Cuenta{' '}
            <a href={enlaceDeCuenta(estado.direccion)} target="_blank" rel="noopener noreferrer" title={estado.direccion}>
              {estado.direccion.slice(0, 6)}…{estado.direccion.slice(-6)}
            </a>
          </p>
          <p style={{ fontSize: 15 }}>
            Saldo: <strong>{monto === null ? 'No pudimos leerlo' : pesos(monto, !Number.isInteger(monto))}</strong>
          </p>
          <p className="nota-chica">Son pesos de prueba, no valen dinero.</p>
          <button type="button" className="boton boton-primario" style={{ alignSelf: 'flex-start' }} onClick={() => void pedir()} disabled={pidiendo} aria-busy={pidiendo}>
            {pidiendo ? 'Cargando…' : 'Cargar 10,000 pesos de prueba'}
          </button>
          {resultado?.tipo === 'exito' && (
            <p role="status" style={{ fontSize: 14 }}>
              Listo, ya tienes 10,000 pesos de prueba.{' '}
              <a href={enlaceDeTransaccion(resultado.hash)} target="_blank" rel="noopener noreferrer">
                Ver movimiento
              </a>
              . Podrás pedir de nuevo el {horaDe(resultado.proximaEn)}
              {horaDe(resultado.proximaEn).endsWith('.') ? '' : '.'}
            </p>
          )}
          {resultado?.tipo === 'espera' && (
            <p role="status" style={{ fontSize: 14 }}>
              {resultado.texto}
            </p>
          )}
          {resultado?.tipo === 'error' && (
            <p role="alert" className="campo-ayuda" style={{ fontSize: 14 }}>
              {resultado.texto}
            </p>
          )}
        </>
      )}
    </section>
  );
}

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
          <p style={{ marginTop: 4, fontSize: 15, color: 'var(--texto-2)', overflowWrap: 'anywhere' }}>{cuenta.correo}</p>
        </div>
        <span className="chip chip-exito">
          <Icono nombre="palomita" tamano={16} grosor={2.4} />
          Correo verificado
        </span>
      </header>

      <div className="fila" style={{ alignItems: 'flex-start' }}>
        <section className="tarjeta" aria-labelledby="avisos-t" style={{ flex: '3 1 440px', padding: '24px 24px 8px' }}>
          <h2 id="avisos-t" className="subtitulo" style={{ marginBottom: 4 }}>
            Avisos por correo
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

      <CuentaDePruebas />

      {error && (
        <p role="alert" className="campo-ayuda" style={{ fontSize: 14 }}>
          {error}
        </p>
      )}

      <div className="tarjeta" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '16px 24px' }}>
        <span style={{ fontSize: 14, color: 'var(--texto-2)' }}>Para volver a entrar necesitarás un código que te mandamos a tu correo.</span>
        <button type="button" className="boton boton-peligro" onClick={() => void cerrarSesion()}>
          Cerrar sesión en este navegador
        </button>
      </div>

      <section className="tarjeta" aria-labelledby="borrar-t" style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '20px 24px' }}>
        <h2 id="borrar-t" className="subtitulo" style={{ fontSize: 18 }}>
          Eliminar mi cuenta
        </h2>
        <p style={{ fontSize: 14, lineHeight: 1.45, color: 'var(--texto-2)' }}>
          Borramos tu nombre y tu correo y cerramos tus sesiones. Los círculos que creaste y aún se están llenando se cancelan, y sales de los demás. No se puede deshacer.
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
