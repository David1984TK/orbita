import { useState } from 'react';
import { Link } from 'react-router-dom';
import { desgloseDeAporte, PORCENTAJE_DE_COMISION } from '@dominio/aporte';
import { desgloseDeRetiro } from '@dominio/retiro';
import { SinCirculoCompleto, useCirculoEnCurso } from '../componentes/CirculoEnCurso';
import { PasosParaAgregar } from '../componentes/AgregarInicio';
import { Hoja } from '../componentes/Hoja';
import { Icono } from '../componentes/Icono';
import { Cabecera, Marco } from '../componentes/Marco';
import { pesos } from '../dinero';
import { estaInstalada } from '../plataforma';
import { iniciales } from '../texto';

const CLAVE_AVISO = 'orbita.avisoInicioCerrado';

export function MiCirculo() {
  const r = useCirculoEnCurso();
  const [verPasos, setVerPasos] = useState(false);
  const [avisoCerrado, setAvisoCerrado] = useState(() => estaInstalada() || localStorage.getItem(CLAVE_AVISO) === '1');

  if (r.fase !== 'listo') return <SinCirculoCompleto r={r} />;
  const c = r.circulo;
  const aporte = desgloseDeAporte(c.cuotaSemanal);
  const retiro = desgloseDeRetiro(c.cuotaSemanal * c.integrantes, 'pesos');

  const cerrarAviso = () => {
    localStorage.setItem(CLAVE_AVISO, '1');
    setAvisoCerrado(true);
  };

  return (
    <Marco>
      <Cabecera
        sobretitulo={`${c.integrantes} integrantes · ${pesos(c.cuotaSemanal)} por semana`}
        titulo={
          <Link to="/circulos" className="titulo-enlace">
            {c.nombre}
            <Icono nombre="abajo" grosor={2.2} color="var(--cobalto)" />
            <span className="solo-lector">, ver mis círculos</span>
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

      <section className="aviso" aria-labelledby="falta-t">
        <span className="cuadro-icono" aria-hidden="true">
          <Icono nombre="palomita" />
        </span>
        <div className="aviso-texto">
          <p className="aviso-titulo" id="falta-t">
            Ya entraron las {c.integrantes} personas
          </p>
          <p className="aviso-detalle">Los aportes y los turnos todavía no están activos: por ahora nadie paga ni se mueve dinero. Cuando lo estén, aquí verás cuándo te toca.</p>
        </div>
      </section>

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
            <dd style={{ fontWeight: 600 }}>{pesos(c.cuotaSemanal)} por semana</dd>
            <dt style={{ color: 'var(--texto-3)' }}>Dura</dt>
            <dd style={{ fontWeight: 600 }}>{c.integrantes} semanas</dd>
            <dt style={{ color: 'var(--texto-3)' }}>Bote de cada turno</dt>
            <dd style={{ fontWeight: 600 }}>{pesos(retiro.bote)}</dd>
            <dt style={{ color: 'var(--texto-3)' }}>Quien cobra recibe</dt>
            <dd style={{ fontSize: 20, fontWeight: 700 }}>{pesos(retiro.recibes)}</dd>
          </dl>
          <p className="nota" style={{ fontSize: 13 }}>
            Con cada aporte se suma {pesos(aporte.comision, true)} de comisión ({PORCENTAJE_DE_COMISION}%).
          </p>
        </aside>
      </div>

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
