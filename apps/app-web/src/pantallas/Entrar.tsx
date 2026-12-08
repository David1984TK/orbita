import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { esCodigoCompleto, formatearCuentaAtras } from '@dominio/codigo';
import { esTelefonoValido, formatearTelefono, normalizarTelefono } from '@dominio/telefono';
import { PasosParaAgregar } from '../componentes/AgregarInicio';
import { CampoCodigo } from '../componentes/CampoCodigo';
import { Icono } from '../componentes/Icono';
import { Fondo, Simbolo } from '../componentes/Marca';
import { estaInstalada } from '../plataforma';

const PASOS = 5;
const ESPERA_PARA_REENVIAR = 45;

export function Entrar() {
  const navegar = useNavigate();
  const [paso, setPaso] = useState(1);
  const [telefono, setTelefono] = useState('');
  const [codigo, setCodigo] = useState('');
  const [segundos, setSegundos] = useState(ESPERA_PARA_REENVIAR);
  const [creandoLlave, setCreandoLlave] = useState(false);

  useEffect(() => {
    if (paso !== 2 || segundos <= 0) return;
    const t = window.setTimeout(() => setSegundos((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [paso, segundos]);

  const siguiente = () => {
    // Si Órbita ya está en la pantalla de inicio, el paso 4 sobra.
    setPaso((p) => (p === 3 && estaInstalada() ? 5 : Math.min(PASOS, p + 1)));
  };
  const atras = () => setPaso((p) => (p === 5 && estaInstalada() ? 3 : Math.max(1, p - 1)));

  const crearLlave = () => {
    // Aquí el navegador pide la huella o el rostro (passkey) y Pollar crea la
    // wallet en auto-custodia. Mientras no exista, se simula la espera.
    setCreandoLlave(true);
    window.setTimeout(() => {
      setCreandoLlave(false);
      siguiente();
    }, 900);
  };

  return (
    <>
      <Fondo />
      <div className="pagina-suelta">
        <Link to="/c/tianguis-del-sabado" className="marca-grande" aria-label="Órbita">
          <Simbolo tamano={40} />
          <span aria-hidden="true">Órbita</span>
        </Link>

        <section className="hoja-fija" aria-labelledby="paso-titulo">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 44 }}>
            {paso > 1 && (
              <button type="button" className="boton boton-redondo vidrio" aria-label="Atrás" onClick={atras}>
                <Icono nombre="atras" tamano={20} grosor={2.2} />
              </button>
            )}
            <div className="rayas" role="progressbar" aria-label={`Paso ${paso} de ${PASOS}`} aria-valuemin={1} aria-valuemax={PASOS} aria-valuenow={paso}>
              {Array.from({ length: PASOS }, (_, i) => (
                <span key={i} className={`raya${i < paso ? ' raya-llena' : ''}`} />
              ))}
            </div>
          </div>

          {paso === 1 && (
            <form
              className="paso"
              onSubmit={(e) => {
                e.preventDefault();
                if (esTelefonoValido(telefono)) siguiente();
              }}
            >
              <div>
                <h1 id="paso-titulo" className="paso-titulo">
                  Tu teléfono
                </h1>
                <p className="paso-texto">Te mandamos un código por WhatsApp para comprobar que es tuyo.</p>
              </div>
              <label className="campo">
                Número de celular
                <span className="campo-caja">
                  <span>+52</span>
                  <span className="campo-separador" aria-hidden="true" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="55 1234 5678"
                    value={formatearTelefono(telefono)}
                    onChange={(e) => setTelefono(normalizarTelefono(e.target.value))}
                    autoFocus
                  />
                </span>
              </label>
              <button type="submit" className="boton boton-primario" disabled={!esTelefonoValido(telefono)}>
                Continuar
              </button>
              <Link to="/recuperar" style={{ alignSelf: 'center', padding: 10, fontSize: 15, fontWeight: 600 }}>
                Perdí mi teléfono
              </Link>
            </form>
          )}

          {paso === 2 && (
            <form
              className="paso"
              onSubmit={(e) => {
                e.preventDefault();
                if (esCodigoCompleto(codigo)) siguiente();
              }}
            >
              <div>
                <h1 id="paso-titulo" className="paso-titulo">
                  Tu código
                </h1>
                <p className="paso-texto">Escribe los 6 números que te mandamos por WhatsApp al {formatearTelefono(telefono)}.</p>
              </div>
              <CampoCodigo valor={codigo} onCambio={setCodigo} etiqueta="Código de 6 números" />
              {segundos > 0 ? (
                <p style={{ fontSize: 14, color: 'var(--texto-2)' }}>¿No te llegó? Puedes pedir otro en {formatearCuentaAtras(segundos)}.</p>
              ) : (
                <button type="button" className="boton boton-texto" style={{ alignSelf: 'flex-start', padding: 0 }} onClick={() => setSegundos(ESPERA_PARA_REENVIAR)}>
                  Mandar otro código
                </button>
              )}
              <button type="submit" className="boton boton-primario" disabled={!esCodigoCompleto(codigo)}>
                Continuar
              </button>
            </form>
          )}

          {paso === 3 && (
            <div className="paso">
              <span aria-hidden="true" style={{ alignSelf: 'center', width: 96, height: 96, borderRadius: 28, background: 'var(--cobalto-suave)', color: 'var(--cobalto)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icono nombre="rostro" tamano={54} grosor={1.5} />
              </span>
              <div style={{ textAlign: 'center' }}>
                <h1 id="paso-titulo" className="paso-titulo">
                  Crea tu llave
                </h1>
                <p className="paso-texto">Tu huella o tu rostro abren Órbita y confirman cada aporte. La llave vive en este teléfono: nadie más la tiene, ni siquiera Órbita.</p>
              </div>
              <button type="button" className="boton boton-primario" onClick={crearLlave} disabled={creandoLlave} aria-busy={creandoLlave}>
                {creandoLlave ? 'Esperando tu confirmación…' : 'Crear mi llave'}
              </button>
              <p className="nota-chica" style={{ marginTop: -8 }}>
                Tu navegador te pedirá confirmar que eres tú.
              </p>
            </div>
          )}

          {paso === 4 && (
            <div className="paso">
              <div>
                <h1 id="paso-titulo" className="paso-titulo">
                  Agrega Órbita a tu inicio
                </h1>
                <p className="paso-texto">Si no lo haces, el navegador puede borrar tu llave cuando pasas días sin abrirlo.</p>
              </div>
              <PasosParaAgregar />
              <button type="button" className="boton boton-primario" onClick={siguiente}>
                Ya la agregué
              </button>
            </div>
          )}

          {paso === 5 && (
            <div className="paso">
              <div>
                <h1 id="paso-titulo" className="paso-titulo">
                  Tu identidad
                </h1>
                <p className="paso-texto">Tres pasos, unos 4 minutos. Así nadie puede entrar al círculo con tu nombre.</p>
              </div>
              <ol className="lista lista-blanca">
                {['Foto de tu INE', 'Una selfie', 'Tu domicilio'].map((t, i) => (
                  <li key={t}>
                    <span className="numero-paso" aria-hidden="true" style={{ flexBasis: 28, width: 28, height: 28, fontSize: 14 }}>
                      {i + 1}
                    </span>
                    <span className="lista-texto" style={{ fontSize: 16 }}>
                      {t}
                    </span>
                  </li>
                ))}
              </ol>
              <button type="button" className="boton boton-primario" onClick={() => navegar('/')}>
                Empezar
              </button>
              <p className="nota-chica" style={{ marginTop: -8 }}>
                El navegador te pedirá permiso para usar la cámara.
              </p>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
