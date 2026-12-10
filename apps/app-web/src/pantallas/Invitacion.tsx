import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { desgloseDeRetiro } from '@dominio/retiro';
import { api, ErrorApi } from '../api';
import { Cargando } from '../componentes/Estados';
import { Icono } from '../componentes/Icono';
import { Fondo, Simbolo } from '../componentes/Marca';
import { pesos } from '../dinero';
import { useCarga } from '../hooks/useCarga';
import { esNavegadorIntegrado } from '../plataforma';
import { useSesion } from '../sesion';
import { iniciales } from '../texto';

/** Lo que ve quien abre el enlace de invitación que llegó por WhatsApp. */
export function Invitacion() {
  const { id: codigo = '' } = useParams();
  const navegar = useNavigate();
  const { estado, recargarCirculos } = useSesion();
  const { datos: inv, error, recargar } = useCarga(() => api.invitacion(codigo), [codigo, estado.fase === 'dentro']);
  const [integrado, setIntegrado] = useState(esNavegadorIntegrado);
  const [entrando, setEntrando] = useState(false);
  const [errorAlEntrar, setErrorAlEntrar] = useState<string | null>(null);

  const conSesion = estado.fase === 'dentro' && !!estado.cuenta.nombre;
  const aqui = encodeURIComponent(`/c/${codigo}`);

  const unirme = async () => {
    setErrorAlEntrar(null);
    setEntrando(true);
    try {
      const { id } = await api.entrarAlCirculo(codigo);
      await recargarCirculos();
      navegar(`/circulos/${id}`);
    } catch (e) {
      setErrorAlEntrar(e instanceof ErrorApi ? e.mensaje : 'Algo salió mal. Intenta de nuevo.');
      setEntrando(false);
      void recargar();
    }
  };

  if (error || !inv) {
    return (
      <>
        <Fondo />
        <div className="pagina-suelta" style={{ justifyContent: 'center' }}>
          {error ? (
            <section className="tarjeta estado-vacio" role="alert" style={{ maxWidth: 520 }}>
              <h1 className="subtitulo" style={{ fontSize: 24 }}>
                {error.estado === 404 ? 'No encontramos esta invitación' : 'No pudimos abrir la invitación'}
              </h1>
              <p className="nota" style={{ fontSize: 16 }}>
                {error.estado === 404 ? 'Puede que el enlace esté incompleto o que el círculo ya no exista. Pídele a quien te invitó que te lo mande de nuevo.' : error.mensaje}
              </p>
              {error.estado !== 404 && (
                <button type="button" className="boton boton-primario" onClick={() => void recargar()}>
                  Intentar de nuevo
                </button>
              )}
            </section>
          ) : (
            <Cargando />
          )}
        </div>
      </>
    );
  }

  const bote = desgloseDeRetiro(inv.cuotaSemanal * inv.integrantes, 'pesos').bote;
  const cancelado = inv.estado === 'cancelado';
  const lleno = !cancelado && inv.lugaresLibres === 0 && !inv.yaEntre;

  return (
    <>
      <Fondo />
      <div style={{ position: 'relative', zIndex: 1, minHeight: '100dvh', padding: '20px 20px 48px' }}>
        <header className="vidrio" style={{ maxWidth: 1080, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, height: 60, padding: '0 10px 0 18px', borderRadius: 999 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 19, fontWeight: 700, letterSpacing: '-0.02em' }}>
            <Simbolo tamano={30} />
            Órbita
          </span>
          {!conSesion && (
            <Link to={`/entrar?siguiente=${aqui}`} className="boton boton-texto">
              Ya tengo cuenta
            </Link>
          )}
        </header>

        {integrado && (
          <section className="vidrio" role="alert" style={{ maxWidth: 1080, margin: '16px auto 0', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16, padding: '16px 16px 16px 20px', borderRadius: 24 }}>
            <span className="cuadro-icono cuadro-icono-precaucion" aria-hidden="true">
              <Icono nombre="alerta" />
            </span>
            <div className="aviso-texto" style={{ flex: '1 1 320px' }}>
              <p className="aviso-titulo">Abriste el enlace dentro de WhatsApp</p>
              <p className="aviso-detalle">Para que tu acceso no se pierda, ábrelo en Safari o Chrome: toca los tres puntos de arriba y elige “Abrir en el navegador”.</p>
            </div>
            <button type="button" className="boton boton-oscuro" onClick={() => setIntegrado(false)}>
              Ya lo abrí en el navegador
            </button>
          </section>
        )}

        <main style={{ maxWidth: 1080, margin: '40px auto 0', display: 'flex', flexWrap: 'wrap', alignItems: 'stretch', gap: 24 }}>
          <section aria-labelledby="inv-t" style={{ flex: '1 1 420px', background: '#fff', borderRadius: 32, padding: 'clamp(24px, 4vw, 36px)', display: 'flex', flexDirection: 'column', gap: 22, boxShadow: '0 30px 60px -36px rgba(33,48,110,0.4)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span className="avatar" aria-hidden="true" style={{ flexBasis: 48, width: 48, height: 48, fontSize: 16 }}>
                {iniciales(inv.organizador)}
              </span>
              <p style={{ fontSize: 16, lineHeight: 1.4, color: 'var(--texto-3)' }}>
                <strong style={{ color: 'var(--tinta)' }}>{inv.organizador}</strong> te invitó a su círculo de ahorro
              </p>
            </div>
            <h1 id="inv-t" style={{ fontSize: 'clamp(34px, 5vw, 44px)', lineHeight: 1.08, fontWeight: 700, letterSpacing: '-0.03em' }}>
              {inv.nombre}
            </h1>
            <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
              {[
                ['Cada semana', pesos(inv.cuotaSemanal)],
                ['Integrantes', String(inv.integrantes)],
                ['Bote', pesos(bote)],
              ].map(([etiqueta, valor]) => (
                <div key={etiqueta} style={{ padding: '14px 16px', borderRadius: 18, background: 'var(--gris)' }}>
                  <dt style={{ fontSize: 13, color: 'var(--texto-2)' }}>{etiqueta}</dt>
                  <dd style={{ marginTop: 4, fontSize: 22, fontWeight: 700 }}>{valor}</dd>
                </div>
              ))}
            </dl>
            <p style={{ fontSize: 15, color: 'var(--texto-2)' }}>
              {cancelado
                ? 'Este círculo se canceló.'
                : lleno
                  ? 'Este círculo ya está lleno.'
                  : `${inv.lugaresLibres === 1 ? 'Queda 1 lugar' : `Quedan ${inv.lugaresLibres} lugares`} de ${inv.integrantes}`}
            </p>
            <div style={{ flex: 1 }} />
            {errorAlEntrar && (
              <p role="alert" className="campo-ayuda">
                {errorAlEntrar}
              </p>
            )}
            {cancelado || lleno ? (
              <Link to={conSesion ? '/circulos/nuevo' : `/entrar?siguiente=${aqui}`} className="boton boton-primario" style={{ height: 56 }}>
                {conSesion ? 'Crear mi propio círculo' : 'Entrar a Órbita'}
              </Link>
            ) : inv.yaEntre ? (
              <Link to={`/circulos/${inv.yaEntre}`} className="boton boton-primario" style={{ height: 56 }}>
                Ya estás dentro: abrir el círculo
              </Link>
            ) : integrado ? (
              <button type="button" className="boton boton-primario" disabled style={{ height: 56 }}>
                Primero ábrelo en tu navegador
              </button>
            ) : conSesion ? (
              <button type="button" className="boton boton-primario" style={{ height: 56 }} onClick={() => void unirme()} disabled={entrando} aria-busy={entrando}>
                {entrando ? 'Entrando…' : 'Unirme al círculo'}
              </button>
            ) : (
              <Link to={`/entrar?siguiente=${aqui}`} className="boton boton-primario" style={{ height: 56 }}>
                Unirme al círculo
              </Link>
            )}
            <p className="nota-chica" style={{ marginTop: -8 }}>
              Sin instalar nada. Para unirte creas tu cuenta con tu teléfono.
            </p>
          </section>

          <section aria-labelledby="como-t" className="vidrio" style={{ flex: '1 1 340px', borderRadius: 32, padding: 'clamp(24px, 4vw, 36px)', display: 'flex', flexDirection: 'column', gap: 22 }}>
            <h2 id="como-t" style={{ fontSize: 22, fontWeight: 700 }}>
              Cómo funciona
            </h2>
            <ol style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {[
                'Cada semana todos aportan lo mismo.',
                'Cada semana una persona recibe el total. La rueda te dice cuándo te toca.',
                'El dinero no lo guarda nadie, ni Órbita: lo retienen reglas que el grupo acordó y nadie puede cambiar.',
              ].map((texto, i) => (
                <li key={texto} style={{ display: 'flex', gap: 14 }}>
                  <span className="numero-paso numero-paso-solido" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span style={{ fontSize: 16, lineHeight: 1.45 }}>{texto}</span>
                </li>
              ))}
            </ol>
          </section>
        </main>
      </div>
    </>
  );
}
