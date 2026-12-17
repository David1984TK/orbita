import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, ErrorApi } from '../api';
import { CirculoEnRed } from '../componentes/CirculoEnRed';
import { Cargando, ErrorDeCarga } from '../componentes/Estados';
import { Icono } from '../componentes/Icono';
import { Cabecera, Marco } from '../componentes/Marco';
import { pesos } from '../dinero';
import { useCarga } from '../hooks/useCarga';
import { useSesion } from '../sesion';
import { cuandoFue } from '../tiempo';
import { iniciales } from '../texto';

/** Cada cuánto se revisa si ya entró alguien más (solo con la pestaña a la vista). */
const REVISAR_CADA_MS = 15_000;

export function Formando() {
  const { id = '' } = useParams();
  const navegar = useNavigate();
  const { recargarCirculos } = useSesion();
  const { datos: f, error, recargar } = useCarga(() => api.circulo(id), [id], REVISAR_CADA_MS);
  const [brindis, setBrindis] = useState<string | null>(null);
  const [cancelando, setCancelando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const reloj = useRef<number>(undefined);

  useEffect(() => () => window.clearTimeout(reloj.current), []);

  // Con el círculo completo y activo en la red, la persona pasa a Mi círculo.
  const alActivarse = useCallback(() => {
    void recargarCirculos();
    navegar('/', { replace: true });
  }, [navegar, recargarCirculos]);

  const avisar = (texto: string) => {
    setBrindis(texto);
    window.clearTimeout(reloj.current);
    reloj.current = window.setTimeout(() => setBrindis(null), 3000);
  };

  if (error) {
    return (
      <Marco>
        <Cabecera titulo="Círculo" volverA={{ a: '/circulos', etiqueta: 'Volver a Mis círculos' }} />
        {error.estado === 404 ? (
          <p className="nota" style={{ fontSize: 16 }}>
            No encontramos este círculo. Puede que el enlace esté incompleto. <Link to="/circulos">Ver mis círculos</Link>
          </p>
        ) : (
          <ErrorDeCarga error={error} onReintentar={() => void recargar()} />
        )}
      </Marco>
    );
  }
  if (!f) {
    return (
      <Marco>
        <Cargando />
      </Marco>
    );
  }

  const completo = f.estado === 'completo';
  const faltan = f.integrantes - f.entraron;
  const enlace = f.enlace ?? '';
  const mensaje = `Te invito a mi círculo de ahorro "${f.nombre}" en Órbita: ${pesos(f.cuotaSemanal)} cada semana entre ${f.integrantes}. Únete aquí:`;

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(enlace);
      avisar('Copiaste el enlace.');
    } catch {
      avisar('No pudimos copiar. Mantén presionado el enlace para copiarlo.');
    }
  };

  const compartir = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: f.nombre, text: mensaje, url: enlace });
        avisar('Mandaste el enlace.');
      } catch {
        // La persona cerró el cuadro de compartir: no es un error.
      }
      return;
    }
    await copiar();
  };

  const cancelar = async () => {
    setCancelando(true);
    try {
      await api.cancelarCirculo(f.id);
      await recargarCirculos();
      navegar('/circulos', { replace: true });
    } catch (e) {
      setCancelando(false);
      setConfirmando(false);
      avisar(e instanceof ErrorApi ? e.mensaje : 'No pudimos cancelar. Intenta de nuevo.');
    }
  };

  // Los lugares alrededor de la rueda: primero quien ya entró, luego los libres.
  const asientos = Array.from({ length: f.integrantes }, (_, i) => {
    const angulo = (-90 + (360 / f.integrantes) * i) * (Math.PI / 180);
    return { x: 120 + 88 * Math.cos(angulo), y: 120 + 88 * Math.sin(angulo), persona: f.participantes[i] };
  });

  return (
    <Marco>
      <Cabecera
        sobretitulo={`${f.integrantes} integrantes · ${pesos(f.cuotaSemanal)} cada semana`}
        titulo={f.nombre}
        volverA={{ a: '/circulos', etiqueta: 'Volver a Mis círculos' }}
      />

      {completo ? (
        <section className="tarjeta" aria-label="Abrir el círculo" style={{ padding: 24 }}>
          <CirculoEnRed f={f} onActivo={alActivarse} />
        </section>
      ) : (
      <div className="fila">
        <section className="tarjeta" aria-labelledby="estado-t" style={{ flex: '1 1 380px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, textAlign: 'center' }}>
          <span className="chip chip-neutro chip-mayusculas">En formación</span>
          <svg width="240" height="240" viewBox="0 0 240 240" role="img" aria-label={`Ya entraron ${f.entraron} de ${f.integrantes} personas; faltan ${faltan}`}>
            <circle cx="120" cy="120" r="88" fill="none" stroke="var(--riel)" strokeWidth="3" strokeDasharray="6 8" />
            {asientos.map((a, i) =>
              a.persona ? (
                <g key={i}>
                  <circle cx={a.x} cy={a.y} r="24" fill={a.persona.esYo ? 'var(--ambar)' : 'var(--cobalto-tenue)'} />
                  <text x={a.x} y={a.y + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill={a.persona.esYo ? '#fff' : 'var(--cobalto)'}>
                    {iniciales(a.persona.nombre)}
                  </text>
                </g>
              ) : (
                <circle key={i} cx={a.x} cy={a.y} r="22" fill="#fff" stroke="#A9AFC2" strokeWidth="2.5" strokeDasharray="5 5" />
              ),
            )}
            <text x="120" y="118" textAnchor="middle" fontSize="40" fontWeight="700" fill="var(--tinta)" letterSpacing="-1">
              {f.entraron} de {f.integrantes}
            </text>
            <text x="120" y="142" textAnchor="middle" fontSize="14" fill="var(--texto-2)">
              ya entraron
            </text>
          </svg>
          <h2 id="estado-t" style={{ fontSize: 22, fontWeight: 700 }}>
            Faltan {faltan} {faltan === 1 ? 'persona' : 'personas'}
          </h2>
          <p style={{ marginTop: -6, fontSize: 15, color: 'var(--texto-2)' }}>Cuando entren todas, el círculo queda completo.</p>
        </section>

        <div style={{ flex: '1 1 340px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="vidrio" aria-labelledby="invita-t" style={{ borderRadius: 24, padding: 28, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 id="invita-t" className="subtitulo">
              Invita a tu grupo
            </h2>
            <p style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--texto-3)' }}>Quien abra el enlace ve el círculo y se une desde su navegador, sin instalar nada.</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 52, padding: '0 6px 0 16px', borderRadius: 14, background: '#fff' }}>
              <span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{enlace.replace(/^https?:\/\//, '')}</span>
              <button type="button" className="boton boton-texto" onClick={() => void copiar()}>
                Copiar
              </button>
            </div>
            <button type="button" className="boton boton-primario" onClick={() => void compartir()} style={{ height: 52 }}>
              <Icono nombre="compartir" tamano={20} />
              Compartir invitación
            </button>
          </section>

          <section className="tarjeta" aria-labelledby="entraron-t" style={{ padding: '20px 24px 8px' }}>
            <h2 id="entraron-t" className="encabezado-seccion" style={{ marginBottom: 4 }}>
              Ya entraron
            </h2>
            <ul className="lista" aria-live="polite">
              {f.participantes.map((p) => (
                <li key={p.id} style={{ minHeight: 56 }}>
                  <span className={`avatar avatar-chico${p.esYo ? ' avatar-tuyo' : ''}`} aria-hidden="true">
                    {iniciales(p.nombre)}
                  </span>
                  <span className="lista-principal" style={{ flex: 1 }}>
                    {p.esYo ? `${p.nombre} (tú)` : p.nombre}
                  </span>
                  <span className="lista-secundario">{p.esOrganizador ? 'Creó el círculo' : cuandoFue(p.unidoEn)}</span>
                </li>
              ))}
            </ul>
          </section>

          {f.soyOrganizador && (
            <section className="tarjeta" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '16px 24px' }}>
              {confirmando ? (
                <>
                  <span style={{ flex: '1 1 220px', fontSize: 14, color: 'var(--texto-2)' }}>
                    Se cancela para todas las personas que ya entraron. El enlace deja de funcionar.
                  </span>
                  <span style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="boton boton-texto" onClick={() => setConfirmando(false)} disabled={cancelando}>
                      No, mantenerlo
                    </button>
                    <button type="button" className="boton boton-peligro" onClick={() => void cancelar()} disabled={cancelando} aria-busy={cancelando}>
                      {cancelando ? 'Cancelando…' : 'Sí, cancelar'}
                    </button>
                  </span>
                </>
              ) : (
                <>
                  <span style={{ fontSize: 14, color: 'var(--texto-2)' }}>¿Ya no lo vas a hacer?</span>
                  <button type="button" className="boton boton-peligro" onClick={() => setConfirmando(true)}>
                    Cancelar este círculo
                  </button>
                </>
              )}
            </section>
          )}
        </div>
      </div>
      )}

      {brindis && (
        <div role="status" className="brindis vidrio">
          <Icono nombre="palomita" tamano={20} grosor={2.4} color="var(--al-dia)" />
          {brindis}
        </div>
      )}
    </Marco>
  );
}
