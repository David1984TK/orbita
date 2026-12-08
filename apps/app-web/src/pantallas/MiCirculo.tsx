import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { desgloseDeAporte, PORCENTAJE_DE_COMISION } from '@dominio/aporte';
import { desgloseDeRetiro } from '@dominio/retiro';
import { PasosParaAgregar } from '../componentes/AgregarInicio';
import { Hoja } from '../componentes/Hoja';
import { Icono } from '../componentes/Icono';
import { Cabecera, Marco } from '../componentes/Marco';
import { Rueda } from '../componentes/Rueda';
import { actividad, circuloActual as c, personas, resumenDelGrupo, yo } from '../datos/ejemplo';
import { pesos } from '../dinero';
import { estaInstalada } from '../plataforma';

const CLAVE_AVISO = 'orbita.avisoInicioCerrado';

export function MiCirculo({ aportando = false }: { aportando?: boolean }) {
  const navegar = useNavigate();
  const [verPasos, setVerPasos] = useState(false);
  const [avisoCerrado, setAvisoCerrado] = useState(() => estaInstalada() || localStorage.getItem(CLAVE_AVISO) === '1');
  const aporte = desgloseDeAporte(c.cuota);
  const retiro = desgloseDeRetiro(c.cuota * c.integrantes, 'pesos');
  const recibe = personas.find((p) => p.turno === c.semanaActual);
  const faltan = c.miTurno - c.semanaActual;

  const cerrarAviso = () => {
    localStorage.setItem(CLAVE_AVISO, '1');
    setAvisoCerrado(true);
  };

  return (
    <Marco>
      <Cabecera
        sobretitulo={`Semana ${c.semanaActual} de ${c.integrantes} · ${c.integrantes} integrantes · ${pesos(c.cuota)} por semana`}
        titulo={
          <Link to="/circulos" className="titulo-enlace">
            {c.nombre}
            <Icono nombre="abajo" grosor={2.2} color="var(--cobalto)" />
            <span className="solo-lector">, ver mis círculos</span>
          </Link>
        }
        acciones={
          <div className="grupo-vidrio vidrio">
            <Link to="/circulos/familia-ortiz" className="boton boton-texto">
              <Icono nombre="compartir" tamano={20} />
              Invitar
            </Link>
            <button type="button" className="boton boton-redondo" aria-label="Avisos, 2 nuevos" style={{ position: 'relative' }}>
              <Icono nombre="campana" />
              <span className="insignia" aria-hidden="true" />
            </button>
          </div>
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
            <p className="aviso-detalle">Así tu llave no se borra aunque pases varios días sin abrir el navegador.</p>
          </div>
          <button type="button" className="boton boton-blanco" onClick={() => setVerPasos(true)}>
            Cómo hacerlo
          </button>
          <button type="button" className="boton boton-redondo" aria-label="Ya no mostrar este aviso" onClick={cerrarAviso}>
            <Icono nombre="cerrar" tamano={18} />
          </button>
        </section>
      )}

      <div className="fila">
        <section className="tarjeta" aria-labelledby="rueda-t" style={{ flex: '2 1 460px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 32 }}>
          <h2 id="rueda-t" className="solo-lector">
            La rueda del círculo
          </h2>
          <Rueda semanas={c.integrantes} actual={c.semanaActual} miTurno={c.miTurno} />
          <div style={{ flex: '1 1 220px', display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div>
              <p style={{ fontSize: 15, color: 'var(--texto-2)' }}>Esta semana recibe</p>
              <p style={{ marginTop: 4, fontSize: 22, fontWeight: 700 }}>{recibe?.nombre ?? 'Alguien del grupo'}</p>
            </div>
            <div style={{ padding: '14px 16px', borderRadius: 16, background: 'var(--ambar-suave)' }}>
              <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--ambar-texto)' }}>Tu turno es la semana {c.miTurno}</p>
              <p style={{ marginTop: 2, fontSize: 14, color: '#6b4a12' }}>
                Faltan {faltan} semanas · {c.fechaDeMiTurno}
              </p>
            </div>
            <ul style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 18px', fontSize: 13, color: 'var(--texto-2)' }}>
              <li style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="punto" aria-hidden="true" />
                Ya cobraron
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="punto" style={{ background: 'var(--ambar)' }} aria-hidden="true" />
                Tú
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="punto punto-vacio" style={{ borderColor: '#C9CEDD' }} aria-hidden="true" />
                Faltan
              </li>
            </ul>
          </div>
        </section>

        <section className="tarjeta" aria-labelledby="aporte-t" style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <h2 id="aporte-t" className="subtitulo">
              Tu aporte de esta semana
            </h2>
            <span className="chip chip-exito">Vas al día</span>
          </div>
          <p style={{ fontSize: 44, fontWeight: 700, letterSpacing: '-0.02em' }}>{pesos(aporte.total)}</p>
          <p style={{ marginTop: -8, fontSize: 15, color: 'var(--texto-2)' }}>Vence el {c.venceAporte}</p>
          <dl className="desglose">
            <dt>Cuota</dt>
            <dd>{pesos(aporte.aCirculo, true)}</dd>
            <dt>Comisión de Órbita ({PORCENTAJE_DE_COMISION}%)</dt>
            <dd>{pesos(aporte.comision, true)}</dd>
          </dl>
          <div style={{ flex: 1 }} />
          <Link to="/aportar" className="boton boton-primario boton-ancho">
            Aportar {pesos(aporte.total)}
          </Link>
        </section>
      </div>

      <div className="rejilla">
        <Link to="/turno" className="tarjeta-enlace">
          <span className="dato-etiqueta">Tu turno</span>
          <span style={{ fontSize: 28, fontWeight: 700 }}>Recibes {pesos(retiro.recibes)}</span>
          <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--ambar-texto)' }}>
            Semana {c.miTurno} · bote de {pesos(retiro.bote)}
          </span>
        </Link>
        <Link to="/grupo" className="tarjeta-enlace">
          <span className="dato-etiqueta">El grupo</span>
          <span style={{ fontSize: 28, fontWeight: 700 }}>{resumenDelGrupo.alDia} al día</span>
          <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--atraso-texto)' }}>{resumenDelGrupo.conAtraso} con atraso</span>
        </Link>
        <Link to="/historial" className="tarjeta-enlace">
          <span className="dato-etiqueta">Mi historial</span>
          <span style={{ fontSize: 28, fontWeight: 700 }}>Nivel Básico</span>
          <span style={{ fontSize: 14, color: 'var(--texto-2)' }}>20 de 20 pagos a tiempo</span>
        </Link>
      </div>

      <section className="tarjeta" aria-labelledby="act-t" style={{ padding: '24px 24px 12px' }}>
        <h2 id="act-t" className="subtitulo" style={{ marginBottom: 8 }}>
          Lo último en el círculo
        </h2>
        <ul className="lista">
          {actividad.map((a) => (
            <li key={a.texto}>
              <span className={`avatar avatar-chico${a.tono === 'tuyo' ? ' avatar-tuyo' : a.tono === 'atraso' ? ' avatar-atraso' : ''}`} aria-hidden="true">
                {a.iniciales}
              </span>
              <span className="lista-texto" style={{ fontSize: 15 }}>
                {a.texto}
              </span>
              <span style={{ fontSize: 14, color: 'var(--texto-2)', whiteSpace: 'nowrap' }}>{a.fecha}</span>
            </li>
          ))}
        </ul>
      </section>

      {verPasos && (
        <Hoja titulo="Agrega Órbita a tu inicio" subtitulo="Tarda menos de un minuto" onCerrar={() => setVerPasos(false)}>
          <p className="nota" style={{ fontSize: 15 }}>
            Si no lo haces, el navegador puede borrar tu llave cuando pasas días sin abrirlo.
          </p>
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

      {aportando && <HojaAportar saldo={yo.saldo} onCerrar={() => navegar('/')} />}
    </Marco>
  );
}

function HojaAportar({ saldo, onCerrar }: { saldo: number; onCerrar: () => void }) {
  const [estado, setEstado] = useState<'pendiente' | 'confirmando' | 'listo'>('pendiente');
  const aporte = desgloseDeAporte(c.cuota);

  const confirmar = () => {
    // Aquí el navegador pedirá la huella o el rostro (passkey) y Pollar firmará
    // la llamada al contrato. Mientras no exista, se simula la espera.
    setEstado('confirmando');
    window.setTimeout(() => setEstado('listo'), 900);
  };

  if (estado === 'listo') {
    return (
      <Hoja titulo="Aporte listo" onCerrar={onCerrar} sinCabecera>
        <div className="exito" role="status" style={{ padding: '24px 8px 8px' }}>
          <span className="circulo-exito" aria-hidden="true">
            <Icono nombre="palomita" tamano={36} grosor={2.4} />
          </span>
          <p style={{ fontSize: 24, fontWeight: 700 }}>Aportaste {pesos(aporte.total)}</p>
          <p style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--texto-2)' }}>
            Quedó registrado en el círculo. Vas al día hasta el {c.alDiaHasta}.
          </p>
          <button type="button" className="boton boton-primario boton-ancho" style={{ marginTop: 8 }} onClick={onCerrar}>
            Volver a mi círculo
          </button>
        </div>
      </Hoja>
    );
  }

  return (
    <Hoja titulo="Aportar" subtitulo={`${c.nombre} · semana ${c.semanaActual} de ${c.integrantes}`} onCerrar={onCerrar}>
      <p style={{ marginTop: 6, fontSize: 52, fontWeight: 700, letterSpacing: '-0.03em', textAlign: 'center' }}>{pesos(aporte.total, true)}</p>
      <dl className="desglose desglose-blanco">
        <dt>Cuota de la semana</dt>
        <dd>{pesos(aporte.aCirculo, true)}</dd>
        <dt>Comisión de Órbita ({PORCENTAJE_DE_COMISION}%)</dt>
        <dd>{pesos(aporte.comision, true)}</dd>
        <dt>
          Costo de la red<small style={{ color: 'var(--al-dia-texto)' }}>Lo paga Órbita</small>
        </dt>
        <dd>{pesos(0, true)}</dd>
        <dt className="desglose-total">Total</dt>
        <dd className="desglose-total">{pesos(aporte.total, true)}</dd>
      </dl>
      <button type="button" className="boton" style={{ justifyContent: 'space-between', minHeight: 56, padding: '0 18px', borderRadius: 20, background: '#fff', textAlign: 'left' }}>
        <span style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--texto-2)' }}>Sale de</span>
          <span>Tu saldo · {pesos(saldo, true)}</span>
        </span>
        <Icono nombre="adelante" tamano={18} grosor={2.2} color="#8A8FA0" />
      </button>
      <p className="nota" style={{ display: 'flex', gap: 10 }}>
        <span style={{ flex: '0 0 20px', color: 'var(--cobalto)' }}>
          <Icono nombre="escudo" tamano={20} />
        </span>
        El dinero va directo al círculo. Ni Órbita ni nadie del grupo puede moverlo fuera de las reglas.
      </p>
      <button type="button" className="boton boton-primario" onClick={confirmar} disabled={estado === 'confirmando'} aria-busy={estado === 'confirmando'}>
        <Icono nombre="rostro" />
        {estado === 'confirmando' ? 'Esperando tu confirmación…' : 'Confirmar con tu huella o tu rostro'}
      </button>
      <p className="nota-chica" style={{ marginTop: -8 }}>
        Tu navegador te pedirá confirmar que eres tú.
      </p>
    </Hoja>
  );
}
