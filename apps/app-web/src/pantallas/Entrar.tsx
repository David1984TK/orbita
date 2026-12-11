import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { esCodigoCompleto, formatearCuentaAtras } from '@dominio/codigo';
import { esCorreoValido, normalizarCorreo } from '@dominio/correo';
import { api, ErrorApi } from '../api';
import { PasosParaAgregar } from '../componentes/AgregarInicio';
import { AvisoSimplificado } from '../componentes/AvisoSimplificado';
import { CampoCodigo } from '../componentes/CampoCodigo';
import { Cargando } from '../componentes/Estados';
import { Icono } from '../componentes/Icono';
import { Fondo, Simbolo } from '../componentes/Marca';
import { estaInstalada } from '../plataforma';
import { rutaSegura, useSesion } from '../sesion';

const ESPERA_PARA_REENVIAR = 45;
/** El servidor acepta nombres de 1 a 40 letras. */
const MAX_NOMBRE_PERSONA = 40;

type Paso = 'correo' | 'codigo' | 'nombre' | 'inicio';

/**
 * Entrar y registrarse son lo mismo: se comprueba el correo con un código que
 * se manda ahí; si es la primera vez, se crea la cuenta ahí mismo y se pide el nombre.
 */
export function Entrar() {
  const navegar = useNavigate();
  const [params] = useSearchParams();
  const siguiente = rutaSegura(params.get('siguiente')) ?? '/';
  const { estado, iniciar, actualizarCuenta } = useSesion();
  const instalada = estaInstalada();

  const [paso, setPaso] = useState<Paso | null>(null);
  const [correo, setCorreo] = useState('');
  // Sin aceptar el aviso no se manda nada: la casilla nunca viene marcada.
  const [aceptaAviso, setAceptaAviso] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState('');
  const [segundos, setSegundos] = useState(ESPERA_PARA_REENVIAR);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Si la persona llegó ya con sesión y nombre, no hay nada que hacer aquí.
  const hizoElFlujo = useRef(false);

  // Con sesión pero sin nombre (cerró la pestaña a medias), se retoma en el nombre.
  useEffect(() => {
    if (paso === null && estado.fase === 'dentro' && !estado.cuenta.nombre) setPaso('nombre');
    if (paso === null && estado.fase === 'fuera') setPaso('correo');
  }, [paso, estado]);

  useEffect(() => {
    if (paso !== 'codigo' || segundos <= 0) return;
    const t = window.setTimeout(() => setSegundos((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [paso, segundos]);

  if (estado.fase === 'cargando' || paso === null) {
    if (estado.fase === 'dentro' && estado.cuenta.nombre && !hizoElFlujo.current) return <Navigate to={siguiente} replace />;
    return <Cargando pantalla />;
  }

  const pasos: Paso[] = instalada ? ['correo', 'codigo', 'nombre'] : ['correo', 'codigo', 'nombre', 'inicio'];
  const numero = pasos.indexOf(paso) + 1;

  const terminar = () => navegar(siguiente, { replace: true });
  const mensajeDe = (e: unknown) => (e instanceof ErrorApi ? e.mensaje : 'Algo salió mal. Intenta de nuevo.');

  const pedirCodigo = async () => {
    setError(null);
    setEnviando(true);
    try {
      await api.pedirCodigo(normalizarCorreo(correo));
      setCodigo('');
      setSegundos(ESPERA_PARA_REENVIAR);
      setPaso('codigo');
    } catch (e) {
      // Si pidió otro código hace un momento, ya le llegó: se sigue al paso del código.
      if (e instanceof ErrorApi && e.codigo === 'espera') {
        setSegundos(e.detalle?.segundos ?? ESPERA_PARA_REENVIAR);
        setPaso('codigo');
      } else {
        setError(mensajeDe(e));
      }
    } finally {
      setEnviando(false);
    }
  };

  const verificar = async () => {
    setError(null);
    setEnviando(true);
    try {
      const { cuenta } = await api.verificar(normalizarCorreo(correo), codigo);
      hizoElFlujo.current = true;
      iniciar(cuenta);
      if (cuenta.nombre) terminar();
      else setPaso('nombre');
    } catch (e) {
      setError(mensajeDe(e));
      setCodigo('');
    } finally {
      setEnviando(false);
    }
  };

  const guardarNombre = async () => {
    setError(null);
    setEnviando(true);
    try {
      const cuenta = await api.guardarNombre(nombre.trim());
      hizoElFlujo.current = true;
      actualizarCuenta(cuenta);
      if (instalada) terminar();
      else setPaso('inicio');
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setEnviando(false);
    }
  };

  const nombreValido = nombre.trim().length > 0;

  return (
    <>
      <Fondo />
      <div className="pagina-suelta">
        <a href="/" className="marca-grande" aria-label="Órbita, ir al inicio">
          <Simbolo tamano={40} />
          <span aria-hidden="true">Órbita</span>
        </a>

        <section className="hoja-fija" aria-labelledby="paso-titulo">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 44 }}>
            {paso === 'codigo' && (
              <button
                type="button"
                className="boton boton-redondo vidrio"
                aria-label="Atrás"
                onClick={() => {
                  setError(null);
                  setPaso('correo');
                }}
              >
                <Icono nombre="atras" tamano={20} grosor={2.2} />
              </button>
            )}
            <div className="rayas" role="progressbar" aria-label={`Paso ${numero} de ${pasos.length}`} aria-valuemin={1} aria-valuemax={pasos.length} aria-valuenow={numero}>
              {pasos.map((p, i) => (
                <span key={p} className={`raya${i < numero ? ' raya-llena' : ''}`} />
              ))}
            </div>
          </div>

          {paso === 'correo' && (
            <form
              className="paso"
              onSubmit={(e) => {
                e.preventDefault();
                if (esCorreoValido(correo) && aceptaAviso && !enviando) void pedirCodigo();
              }}
            >
              <div>
                <h1 id="paso-titulo" className="paso-titulo">
                  Tu correo
                </h1>
                <p className="paso-texto">Te mandamos un código para comprobar que es tuyo. Si es tu primera vez, aquí mismo creas tu cuenta.</p>
              </div>
              <label className="campo">
                Correo electrónico
                <span className="campo-caja">
                  <input
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="tucorreo@ejemplo.com"
                    maxLength={254}
                    value={correo}
                    onChange={(e) => setCorreo(e.target.value)}
                    autoFocus
                  />
                </span>
              </label>
              <AvisoSimplificado aceptado={aceptaAviso} onCambio={setAceptaAviso} />
              {error && (
                <p role="alert" className="campo-ayuda">
                  {error}
                </p>
              )}
              <button type="submit" className="boton boton-primario" disabled={!esCorreoValido(correo) || !aceptaAviso || enviando} aria-busy={enviando}>
                {enviando ? 'Mandando el código…' : 'Continuar'}
              </button>
              <Link to="/recuperar" style={{ alignSelf: 'center', padding: 10, fontSize: 15, fontWeight: 600 }}>
                Cambié o perdí mi correo
              </Link>
            </form>
          )}

          {paso === 'codigo' && (
            <form
              className="paso"
              onSubmit={(e) => {
                e.preventDefault();
                if (esCodigoCompleto(codigo) && !enviando) void verificar();
              }}
            >
              <div>
                <h1 id="paso-titulo" className="paso-titulo">
                  Tu código
                </h1>
                <p className="paso-texto">Escribe los 6 números que te mandamos a {normalizarCorreo(correo)}. Si no lo ves, revisa la carpeta de spam.</p>
              </div>
              <CampoCodigo valor={codigo} onCambio={setCodigo} etiqueta="Código de 6 números" />
              {error && (
                <p role="alert" className="campo-ayuda">
                  {error}
                </p>
              )}
              {segundos > 0 ? (
                <p style={{ fontSize: 14, color: 'var(--texto-2)' }}>¿No te llegó? Puedes pedir otro en {formatearCuentaAtras(segundos)}.</p>
              ) : (
                <button type="button" className="boton boton-texto" style={{ alignSelf: 'flex-start', padding: 0 }} onClick={() => void pedirCodigo()} disabled={enviando}>
                  Mandar otro código
                </button>
              )}
              <button type="submit" className="boton boton-primario" disabled={!esCodigoCompleto(codigo) || enviando} aria-busy={enviando}>
                {enviando ? 'Comprobando…' : 'Continuar'}
              </button>
            </form>
          )}

          {paso === 'nombre' && (
            <form
              className="paso"
              onSubmit={(e) => {
                e.preventDefault();
                if (nombreValido && !enviando) void guardarNombre();
              }}
            >
              <div>
                <h1 id="paso-titulo" className="paso-titulo">
                  ¿Cómo te llamas?
                </h1>
                <p className="paso-texto">Este es el nombre que verán las personas de tus círculos. Tu correo nunca se le muestra a nadie.</p>
              </div>
              <label className="campo">
                Tu nombre
                <span className="campo-caja">
                  <input type="text" autoComplete="name" placeholder="Marisol Reyes" maxLength={MAX_NOMBRE_PERSONA} value={nombre} onChange={(e) => setNombre(e.target.value)} autoFocus />
                </span>
              </label>
              {error && (
                <p role="alert" className="campo-ayuda">
                  {error}
                </p>
              )}
              <button type="submit" className="boton boton-primario" disabled={!nombreValido || enviando} aria-busy={enviando}>
                {enviando ? 'Guardando…' : 'Continuar'}
              </button>
            </form>
          )}

          {paso === 'inicio' && (
            <div className="paso">
              <div>
                <h1 id="paso-titulo" className="paso-titulo">
                  Agrega Órbita a tu inicio
                </h1>
                <p className="paso-texto">Así abre como una app y la encuentras sin buscar el enlace.</p>
              </div>
              <PasosParaAgregar />
              <button type="button" className="boton boton-primario" onClick={terminar}>
                Ya la agregué
              </button>
              <button type="button" className="boton boton-texto" onClick={terminar}>
                Ahora no
              </button>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
