import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icono } from '../componentes/Icono';
import { Cabecera, Marco } from '../componentes/Marco';
import { enFormacion as f } from '../datos/ejemplo';
import { pesos } from '../dinero';

const MENSAJE = `Te invito a mi círculo de ahorro "${f.nombre}" en Órbita: ${pesos(f.cuota)} cada semana entre ${f.integrantes}. Únete aquí:`;

export function Formando() {
  const [brindis, setBrindis] = useState<string | null>(null);
  const reloj = useRef<number>(undefined);
  const faltan = f.integrantes - f.entraron.length;

  useEffect(() => () => window.clearTimeout(reloj.current), []);

  const avisar = (texto: string) => {
    setBrindis(texto);
    window.clearTimeout(reloj.current);
    reloj.current = window.setTimeout(() => setBrindis(null), 3000);
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(`https://${f.enlace}`);
      avisar('Copiaste el enlace.');
    } catch {
      avisar('No pudimos copiar. Mantén presionado el enlace para copiarlo.');
    }
  };

  const compartir = async () => {
    const url = `https://${f.enlace}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: f.nombre, text: MENSAJE, url });
        avisar('Mandaste el enlace.');
      } catch {
        // La persona cerró el cuadro de compartir: no es un error.
      }
      return;
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${MENSAJE} ${url}`)}`, '_blank', 'noopener');
    avisar('Mandaste el enlace.');
  };

  // Los lugares alrededor de la rueda: primero quien ya entró, luego los libres.
  const asientos = Array.from({ length: f.integrantes }, (_, i) => {
    const angulo = (-90 + (360 / f.integrantes) * i) * (Math.PI / 180);
    return { x: 120 + 88 * Math.cos(angulo), y: 120 + 88 * Math.sin(angulo), persona: f.entraron[i] };
  });

  return (
    <Marco>
      <Cabecera
        sobretitulo={`${f.integrantes} integrantes · ${pesos(f.cuota)} cada semana`}
        titulo={f.nombre}
        volverA={{ a: '/circulos', etiqueta: 'Volver a Mis círculos' }}
      />

      <div className="fila">
        <section className="tarjeta" aria-labelledby="estado-t" style={{ flex: '1 1 380px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, textAlign: 'center' }}>
          <span className="chip chip-neutro chip-mayusculas">En formación</span>
          <svg width="240" height="240" viewBox="0 0 240 240" role="img" aria-label={`Ya entraron ${f.entraron.length} de ${f.integrantes} personas; faltan ${faltan}`}>
            <circle cx="120" cy="120" r="88" fill="none" stroke="var(--riel)" strokeWidth="3" strokeDasharray="6 8" />
            {asientos.map((a, i) =>
              a.persona ? (
                <g key={i}>
                  <circle cx={a.x} cy={a.y} r="24" fill={a.persona.esYo ? 'var(--ambar)' : 'var(--cobalto-tenue)'} />
                  <text x={a.x} y={a.y + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill={a.persona.esYo ? '#fff' : 'var(--cobalto)'}>
                    {a.persona.iniciales}
                  </text>
                </g>
              ) : (
                <circle key={i} cx={a.x} cy={a.y} r="22" fill="#fff" stroke="#A9AFC2" strokeWidth="2.5" strokeDasharray="5 5" />
              ),
            )}
            <text x="120" y="118" textAnchor="middle" fontSize="40" fontWeight="700" fill="var(--tinta)" letterSpacing="-1">
              {f.entraron.length} de {f.integrantes}
            </text>
            <text x="120" y="142" textAnchor="middle" fontSize="14" fill="var(--texto-2)">
              ya entraron
            </text>
          </svg>
          <h2 id="estado-t" style={{ fontSize: 22, fontWeight: 700 }}>
            Faltan {faltan} {faltan === 1 ? 'persona' : 'personas'}
          </h2>
          <p style={{ marginTop: -6, fontSize: 15, color: 'var(--texto-2)' }}>Cuando entren todas, el círculo arranca.</p>
        </section>

        <div style={{ flex: '1 1 340px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="vidrio" aria-labelledby="invita-t" style={{ borderRadius: 24, padding: 28, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 id="invita-t" className="subtitulo">
              Invita por WhatsApp
            </h2>
            <p style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--texto-3)' }}>Quien abra el enlace ve el círculo y se une desde su navegador, sin instalar nada.</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 52, padding: '0 6px 0 16px', borderRadius: 14, background: '#fff' }}>
              <span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.enlace}</span>
              <button type="button" className="boton boton-texto" onClick={copiar}>
                Copiar
              </button>
            </div>
            <button type="button" className="boton boton-primario" onClick={compartir} style={{ height: 52 }}>
              <Icono nombre="compartir" tamano={20} />
              Compartir por WhatsApp
            </button>
            <Link to="/c/tianguis-del-sabado" style={{ alignSelf: 'center', fontSize: 14, fontWeight: 600, padding: 8 }}>
              Ver lo que recibe quien abre el enlace
            </Link>
          </section>

          <section className="tarjeta" aria-labelledby="entraron-t" style={{ padding: '20px 24px 8px' }}>
            <h2 id="entraron-t" className="encabezado-seccion" style={{ marginBottom: 4 }}>
              Ya entraron
            </h2>
            <ul className="lista">
              {f.entraron.map((p) => (
                <li key={p.nombre} style={{ minHeight: 56 }}>
                  <span className={`avatar avatar-chico${p.esYo ? ' avatar-tuyo' : ''}`} aria-hidden="true">
                    {p.iniciales}
                  </span>
                  <span className="lista-principal" style={{ flex: 1 }}>
                    {p.nombre}
                  </span>
                  <span className="lista-secundario">{p.cuando}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {brindis && (
        <div role="status" className="brindis vidrio">
          <Icono nombre="palomita" tamano={20} grosor={2.4} color="var(--al-dia)" />
          {brindis}
        </div>
      )}
    </Marco>
  );
}
