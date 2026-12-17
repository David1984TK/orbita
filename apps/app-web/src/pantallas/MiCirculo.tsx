import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { SinCirculoCompleto, useCirculoEnCurso } from '../componentes/CirculoEnCurso';
import { PasosParaAgregar } from '../componentes/AgregarInicio';
import { RecuperaGarantia } from '../componentes/RecuperaGarantia';
import { Hoja } from '../componentes/Hoja';
import { Icono } from '../componentes/Icono';
import { Cabecera, Marco } from '../componentes/Marco';
import { useBilletera } from '../billetera';
import { exigirMismaRonda, useEscritura } from '../hooks/useEscritura';
import { guardarHash } from '../historial';
import { fechaLimite, pesosDeUnidades } from '../montos';
import { aportar } from '../stellar/circulo';
import { enlaceDeTransaccion } from '../stellar/expert';
import { estaInstalada } from '../plataforma';
import { iniciales } from '../texto';

const CLAVE_AVISO = 'orbita.avisoInicioCerrado';

export function MiCirculo() {
  const r = useCirculoEnCurso();
  const { estado: billetera, firmante, saldo, recargarSaldo, reintentar } = useBilletera();
  const escritura = useEscritura();
  const [confirmar, setConfirmar] = useState(false);
  // Hash y ronda del aporte enviado desde esta pantalla: ligados a su ronda para no mostrarlos en la siguiente.
  const [enviado, setEnviado] = useState<{ ronda: number; hash: string } | null>(null);
  const [verPasos, setVerPasos] = useState(false);
  const [avisoCerrado, setAvisoCerrado] = useState(() => estaInstalada() || localStorage.getItem(CLAVE_AVISO) === '1');

  if (r.fase !== 'listo') return <SinCirculoCompleto r={r} />;
  const c = r.circulo;
  const m = r.modelo;
  const activo = m.estado === 'Activo';
  const faltaSaldo = saldo !== null && saldo < m.cuota;
  const aporteEnviado = enviado !== null && enviado.ronda === m.rondaBase;
  // Tras aportar se da por hecho hasta que el refresco lo confirme: evita un segundo clic (#10 engañoso).
  const yoAporte = m.yoAporte === true || aporteEnviado ? true : m.yoAporte;
  const hashAporte = aporteEnviado ? enviado.hash : null;
  const puedeAportar = activo && yoAporte === false && firmante !== null && !faltaSaldo;

  const hacerAporte = async () => {
    if (!firmante || c.circuloEnRed === null) return;
    const res = await escritura.ejecutar(async () => {
      const ronda = await exigirMismaRonda(c.circuloEnRed as number, m);
      return { ...(await aportar(firmante, c.circuloEnRed as number)), ronda };
    });
    if (!res) {
      void r.recargar(); // si la ronda cambió, se vuelve a leer lo que dice el contrato
      return;
    }
    guardarHash(c.circuloEnRed, 'aporte', res.ronda, res.hash);
    setEnviado({ ronda: res.ronda, hash: res.hash });
    setConfirmar(false);
    void recargarSaldo();
    await r.recargar();
  };

  const estadoSinLeer: ReactNode =
    billetera.fase === 'preparando' ? (
      `Preparando tu cuenta: ${billetera.paso}`
    ) : billetera.fase === 'error' ? (
      <>
        {billetera.mensaje}{' '}
        <button type="button" className="boton boton-texto" onClick={reintentar}>
          Reintentar
        </button>
      </>
    ) : billetera.fase === 'no_disponible' ? (
      'Tu cuenta de pruebas no está disponible en este dispositivo.'
    ) : (
      'No se pudo leer tu aportación, reintentando.'
    );

  const cerrarAviso = () => {
    localStorage.setItem(CLAVE_AVISO, '1');
    setAvisoCerrado(true);
  };

  return (
    <Marco>
      <Cabecera
        sobretitulo={`${c.integrantes} integrantes · ${pesosDeUnidades(m.cuota)} por ronda`}
        titulo={
          <Link to="/circulos" className="titulo-enlace" aria-label={`${c.nombre}, ver mis círculos`}>
            {c.nombre}
            <Icono nombre="abajo" grosor={2.2} color="var(--cobalto)" />
          </Link>
        }
      />

      {!avisoCerrado && (
        <section className="aviso" aria-labelledby="aviso-inicio">
          <span className="cuadro-icono cuadro-icono-solido" aria-hidden="true">
            <Icono nombre="compartir" />
          </span>
          <div className="aviso-texto">
            <p className="aviso-titulo" id="aviso-inicio">
              Agrega Órbita a tu pantalla de inicio
            </p>
            <p className="aviso-detalle">Así la abres como una app, sin buscar el enlace.</p>
          </div>
          <button type="button" className="boton boton-blanco" onClick={() => setVerPasos(true)}>
            Cómo hacerlo
          </button>
          <button type="button" className="boton boton-redondo" aria-label="Ya no mostrar este aviso" onClick={cerrarAviso}>
            <Icono nombre="cerrar" tamano={18} />
          </button>
        </section>
      )}

      {m.estado === 'Completado' ? (
        <section className="aviso" aria-labelledby="ronda-t">
          <span className="cuadro-icono" aria-hidden="true">
            <Icono nombre="palomita" />
          </span>
          <div className="aviso-texto">
            <p className="aviso-titulo" id="ronda-t">
              ¡Terminaron el círculo!
            </p>
            <p className="aviso-detalle">Las {m.rondas} personas ya cobraron su turno. Gracias por cumplir: lo que hiciste aquí queda en tu historial.</p>
          </div>
        </section>
      ) : (
        <section className="tarjeta" aria-labelledby="ronda-t" style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 id="ronda-t" className="encabezado-seccion">
            Ronda {m.ronda} de {m.rondas}
          </h2>
          <p style={{ fontSize: 17 }}>
            Tu aportación es de <strong>{pesosDeUnidades(m.cuota)}</strong>
            {m.vence ? <> y la fecha límite es el {fechaLimite(m.vence)}</> : ' (no se pudo leer la fecha límite, reintentando)'}.
          </p>
          <p className="nota">
            {yoAporte ? 'Ya aportaste en esta ronda.' : yoAporte === false ? 'Todavía no aportas en esta ronda.' : estadoSinLeer}{' '}
            {m.faltan > 0 ? `Faltan ${m.faltan} de ${m.rondas} aportaciones.` : 'Ya aportaron todas las personas.'}
          </p>
          {m.miDeuda === null && <p className="nota">No se pudo leer tu deuda con el círculo, reintentando.</p>}
          {m.miDeuda !== null && m.miDeuda > 0n && <p className="nota">Tienes una deuda de {pesosDeUnidades(m.miDeuda)} con el círculo; se descuenta de lo que cobres.</p>}
          {saldo !== null && (
            <p className="nota">
              Tu saldo: {pesosDeUnidades(saldo)}.{' '}
              {faltaSaldo && (
                <>
                  No alcanza para aportar. <Link to="/perfil">Carga pesos de prueba en tu perfil</Link>.
                </>
              )}
            </p>
          )}
          {yoAporte === false && (
            <button type="button" className="boton boton-primario boton-ancho" disabled={!puedeAportar || escritura.enviando} onClick={() => setConfirmar(true)}>
              Aportar {pesosDeUnidades(m.cuota)}
            </button>
          )}
          {hashAporte && (
            <p className="nota" role="status">
              Listo, tu aportación quedó registrada.{' '}
              <a href={enlaceDeTransaccion(hashAporte)} target="_blank" rel="noreferrer">
                Ver en Stellar Expert
              </a>
            </p>
          )}
        </section>
      )}

      <RecuperaGarantia circuloEnRed={c.circuloEnRed} modelo={m} recargar={r.recargar} />

      <div className="fila" style={{ alignItems: 'flex-start' }}>
        <section className="tarjeta" aria-labelledby="gente-t" style={{ flex: '3 1 380px', padding: '20px 24px 8px' }}>
          <h2 id="gente-t" className="encabezado-seccion" style={{ marginBottom: 4 }}>
            Quiénes están
          </h2>
          <ul className="lista">
            {c.participantes.map((p) => (
              <li key={p.id} style={{ minHeight: 56 }}>
                <span className={`avatar avatar-chico${p.esYo ? ' avatar-tuyo' : ''}`} aria-hidden="true">
                  {iniciales(p.nombre)}
                </span>
                <span className="lista-principal" style={{ flex: 1 }}>
                  {p.esYo ? `${p.nombre} (tú)` : p.nombre}
                </span>
                {activo && p.direccion && (
                  <span className={`chip ${m.integrantes.find((i) => i.direccion === p.direccion)?.aporto ? 'chip-exito' : 'chip-ambar'}`}>
                    {m.integrantes.find((i) => i.direccion === p.direccion)?.aporto ? 'Aportó' : 'Pendiente'}
                  </span>
                )}
                {p.esOrganizador && <span className="chip chip-neutro">Lo creó</span>}
              </li>
            ))}
          </ul>
        </section>

        <aside className="vidrio" aria-labelledby="cuentas-t" style={{ flex: '2 1 300px', borderRadius: 24, padding: 28, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 id="cuentas-t" className="subtitulo">
            Las cuentas del círculo
          </h2>
          <dl className="desglose">
            <dt style={{ color: 'var(--texto-3)' }}>Cada quien aporta</dt>
            <dd style={{ fontWeight: 600 }}>{pesosDeUnidades(m.cuota)} por ronda</dd>
            <dt style={{ color: 'var(--texto-3)' }}>Dura</dt>
            <dd style={{ fontWeight: 600 }}>{m.rondas} rondas</dd>
            <dt style={{ color: 'var(--texto-3)' }}>Bote de cada turno</dt>
            <dd style={{ fontWeight: 600 }}>{pesosDeUnidades(m.bote)}</dd>
            <dt style={{ color: 'var(--texto-3)' }}>Quien cobra recibe</dt>
            <dd style={{ fontSize: 20, fontWeight: 700 }}>{pesosDeUnidades(m.neto)}</dd>
          </dl>
          <p className="nota" style={{ fontSize: 13 }}>
            Al cobrar se descuenta 1% de comisión del bote. Aportar no cuesta nada extra: pagas solo la cuota.
          </p>
        </aside>
      </div>

      {confirmar && (
        <Hoja titulo="Confirma tu aportación" subtitulo={`Ronda ${m.ronda} de ${m.rondas}`} onCerrar={() => !escritura.enviando && setConfirmar(false)}>
          <dl className="desglose">
            <dt>Vas a aportar</dt>
            <dd className="desglose-total">{pesosDeUnidades(m.cuota)}</dd>
          </dl>
          <p className="nota">Se descuenta de tu saldo{saldo !== null ? ` de ${pesosDeUnidades(saldo)}` : ''}. No hay comisión extra por aportar.</p>
          {escritura.error && (
            <p role="alert" className="campo-ayuda" style={{ fontSize: 14 }}>
              {escritura.error}
            </p>
          )}
          <button type="button" className="boton boton-primario boton-ancho" disabled={escritura.enviando || !puedeAportar} onClick={() => void hacerAporte()}>
            {escritura.enviando ? 'Enviando…' : `Aportar ${pesosDeUnidades(m.cuota)}`}
          </button>
          <button type="button" className="boton boton-texto" disabled={escritura.enviando} onClick={() => setConfirmar(false)}>
            Cancelar
          </button>
        </Hoja>
      )}

      {verPasos && (
        <Hoja titulo="Agrega Órbita a tu inicio" subtitulo="Tarda menos de un minuto" onCerrar={() => setVerPasos(false)}>
          <PasosParaAgregar />
          <button
            type="button"
            className="boton boton-primario"
            onClick={() => {
              setVerPasos(false);
              cerrarAviso();
            }}
          >
            Ya la agregué
          </button>
        </Hoja>
      )}
    </Marco>
  );
}
