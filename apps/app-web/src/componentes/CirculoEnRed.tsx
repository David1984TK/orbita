import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ErrorApi, type DetalleDeCirculo } from '../api';
import { useBilletera } from '../billetera';
import { useCarga } from '../hooks/useCarga';
import { crearCirculo, leerCirculo, resultadoDeCreacion, unirse } from '../stellar/circulo';
import { traducirError } from '../stellar/errores';
import { enlaceDeTransaccion } from '../stellar/expert';
import { garantiaParaLugar, posicionEnRueda } from '../stellar/garantia';
import { pesosAUnidades, unidadesAPesos } from '../stellar/red';
import { Cargando } from './Estados';

const REVISAR_RED_MS = 8_000;
const REVISAR_SERVIDOR_MS = 8_000;

const clavePendiente = (id: string) => `orbita.enRed.${id}`;
/** Una transacción sin confirmar tras este tiempo ya venció (dura 120 s): se da por no enviada. */
const VENCE_PENDIENTE_MS = 5 * 60_000;

/** Lo que se recuerda de una creación: primero el hash (antes de confirmar), luego el número. */
interface Pendiente {
  hash?: string;
  circuloId?: number;
  enviadoEn: number;
}
function leerPendiente(id: string): Pendiente | null {
  try {
    const v = window.localStorage.getItem(clavePendiente(id));
    if (!v) return null;
    if (/^\d+$/.test(v)) return { circuloId: Number(v), enviadoEn: Date.now() };
    const o = JSON.parse(v) as Pendiente;
    return o && (o.hash || o.circuloId !== undefined) ? o : null;
  } catch {
    return null;
  }
}
function guardarPendiente(id: string, p: Pendiente | null) {
  try {
    if (p === null) window.localStorage.removeItem(clavePendiente(id));
    else window.localStorage.setItem(clavePendiente(id), JSON.stringify(p));
  } catch {
    // Sin almacenamiento: no se podrá recordar el envío.
  }
}

const textoDeError = (e: unknown): string => (e instanceof ErrorApi ? e.mensaje : traducirError(e).message);

const verPesos = (u: bigint) => `$${Number(unidadesAPesos(u)).toLocaleString('es-MX')}`;

/** Paso "en la red" de un círculo que ya está completo: abrirlo y tomar cada quien su lugar. */
export function CirculoEnRed({ f, onActivo }: { f: DetalleDeCirculo; onActivo: () => void }) {
  const billetera = useBilletera();
  const { estado, firmante, saldo, recargarSaldo } = billetera;
  const [enviando, setEnviando] = useState(false);
  const [mensajeError, setMensajeError] = useState<string | null>(null);
  const [hash, setHash] = useState<string | null>(null);
  const [pendiente, setPendienteEstado] = useState<Pendiente | null>(() => leerPendiente(f.id));
  const [confirmando, setConfirmando] = useState(false);
  const enCurso = useRef(false);
  const setPendiente = useCallback(
    (p: Pendiente | null) => {
      guardarPendiente(f.id, p);
      setPendienteEstado(p);
    },
    [f.id],
  );
  const [registrado, setRegistrado] = useState<number | null>(f.circuloEnRed);

  // El servidor puede enterarse antes que esta pantalla (otra pestaña, otro dispositivo).
  const { datos: servidor } = useCarga(() => api.circulo(f.id), [f.id], f.circuloEnRed === null ? REVISAR_SERVIDOR_MS : undefined);
  const enRed = registrado ?? servidor?.circuloEnRed ?? f.circuloEnRed;
  const participantes = (servidor ?? f).participantes;

  const miLugar = posicionEnRueda({ participantes }, 'yo');
  const lugarParaGarantia = f.soyOrganizador && enRed === null ? 0 : miLugar;
  const cuota = useMemo(() => {
    try {
      return pesosAUnidades(f.cuotaSemanal);
    } catch {
      return null;
    }
  }, [f.cuotaSemanal]);
  const miDireccion = estado.fase === 'lista' ? estado.direccion : null;

  const { datos: onChain, error: errorLectura } = useCarga(
    () => (enRed === null ? Promise.resolve(null) : leerCirculo(enRed)),
    [enRed],
    enRed === null ? undefined : REVISAR_RED_MS,
  );
  const { datos: garantia, error: errorGarantia, recargar: recargarGarantia } = useCarga(
    () => (miDireccion && cuota !== null && lugarParaGarantia >= 0 ? garantiaParaLugar(miDireccion, cuota, f.integrantes, lugarParaGarantia) : Promise.resolve(null)),
    [miDireccion, lugarParaGarantia, f.integrantes, cuota],
  );

  const yaEstoy = !!(onChain && miDireccion && Object.values(onChain.posiciones).includes(miDireccion));
  const activo = onChain?.estado === 'Activo' || onChain?.estado === 'Completado';
  useEffect(() => {
    if (activo) onActivo();
  }, [activo, onActivo]);

  /** Avisa al servidor. Si ya estaba registrado, lo da por bueno. */
  const registrar = useCallback(
    async (idRed: number) => {
      try {
        const actualizado = await api.registrarEnRed(f.id, idRed);
        setPendiente(null);
        setRegistrado(actualizado.circuloEnRed ?? idRed);
      } catch (e) {
        if (e instanceof ErrorApi && e.estado === 409 && e.codigo === 'ya_registrado') {
          const actual = await api.circulo(f.id);
          if (actual.circuloEnRed !== null) {
            setPendiente(null);
            setRegistrado(actual.circuloEnRed);
            return;
          }
        }
        throw e;
      }
    },
    [f.id, setPendiente],
  );

  /**
   * Aclara una creación anterior antes de permitir otra. Devuelve 'libre' si se puede crear,
   * 'esperando' si la transacción sigue en camino y 'registrado' si ya quedó ligada.
   */
  const resolverPendiente = useCallback(async (): Promise<'libre' | 'esperando' | 'registrado'> => {
    const p = leerPendiente(f.id);
    if (!p) return 'libre';
    if (p.circuloId !== undefined) {
      await registrar(p.circuloId);
      return 'registrado';
    }
    if (!p.hash) return 'libre';
    const r = await resultadoDeCreacion(p.hash);
    if (r.estado === 'exito') {
      setPendiente({ ...p, circuloId: r.circuloId });
      await registrar(r.circuloId);
      return 'registrado';
    }
    if (r.estado === 'fallida') {
      setPendiente(null);
      return 'libre';
    }
    if (Date.now() - p.enviadoEn > VENCE_PENDIENTE_MS) {
      setPendiente(null);
      return 'libre';
    }
    return 'esperando';
  }, [f.id, registrar, setPendiente]);

  // Al abrir la pantalla, si quedó una creación a medias, se aclara sola.
  useEffect(() => {
    if (!f.soyOrganizador || f.circuloEnRed !== null || !leerPendiente(f.id)) return;
    setConfirmando(true);
    resolverPendiente()
      .then((r) => {
        if (r === 'esperando') setMensajeError('Tu círculo se está confirmando en la red. Esperamos un momento y lo terminamos.');
      })
      .catch((e) => setMensajeError(textoDeError(e)))
      .finally(() => setConfirmando(false));
  }, [f.id, f.soyOrganizador, f.circuloEnRed, resolverPendiente]);

  const ejecutar = async (accion: () => Promise<string | null>) => {
    if (enCurso.current) return;
    enCurso.current = true;
    setEnviando(true);
    setMensajeError(null);
    setHash(null);
    try {
      const h = await accion();
      if (h) setHash(h);
      await recargarSaldo();
    } catch (e) {
      setMensajeError(textoDeError(e));
    } finally {
      enCurso.current = false;
      setEnviando(false);
    }
  };

  const abrir = () =>
    ejecutar(async () => {
      if (!firmante || cuota === null) return null;
      // Nunca se crea si hay una creación anterior sin aclarar.
      const previo = await resolverPendiente();
      if (previo === 'registrado') return null;
      if (previo === 'esperando') {
        setMensajeError('Tu círculo anterior todavía se está confirmando. Espera un momento y vuelve a intentar.');
        return null;
      }
      // Última revisión: quizá otra pestaña ya lo abrió.
      const actual = await api.circulo(f.id);
      if (actual.circuloEnRed !== null) {
        setPendiente(null);
        setRegistrado(actual.circuloEnRed);
        return null;
      }
      const r = await crearCirculo(firmante, { cuotaPesos: f.cuotaSemanal, integrantes: f.integrantes, posicion: 0 }, (h) =>
        setPendiente({ hash: h, enviadoEn: Date.now() }),
      );
      setPendiente({ hash: r.hash, circuloId: r.circuloId, enviadoEn: Date.now() });
      setHash(r.hash);
      await registrar(r.circuloId);
      return r.hash;
    });

  const tomarLugar = () =>
    ejecutar(async () => {
      if (!firmante || enRed === null) return null;
      const r = await unirse(firmante, enRed, miLugar);
      return r.hash;
    });

  if (estado.fase === 'no_disponible') {
    return <p className="nota">Por ahora tu cuenta no puede abrir círculos en la red.</p>;
  }
  if (estado.fase === 'preparando') return <Cargando texto={estado.paso ? `Preparando tu cuenta: ${estado.paso}` : 'Preparando tu cuenta…'} />;
  if (estado.fase === 'error') {
    return (
      <div role="alert">
        <p className="nota">{estado.mensaje}</p>
        <button type="button" className="boton boton-texto" onClick={() => void billetera.reintentar()}>
          Reintentar
        </button>
      </div>
    );
  }

  if (activo) {
    return (
      <div role="status" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700 }}>¡Listo! El círculo empezó</h2>
        <Link to="/" className="boton boton-primario" style={{ height: 52 }}>
          Ir a Mi círculo
        </Link>
      </div>
    );
  }

  const faltaSaldo = garantia != null && saldo !== null && saldo < garantia;
  const puedeAbrir = f.soyOrganizador && enRed === null;
  const puedeUnirme = enRed !== null && !yaEstoy && miLugar >= 0 && onChain?.estado === 'Formando';
  const accionHabilitada = !enviando && !confirmando && !faltaSaldo && garantia != null && cuota !== null;

  const ocupados = onChain ? new Set(Object.values(onChain.posiciones)) : new Set<string>();
  const tomaron = participantes.filter((p) => p.direccion && ocupados.has(p.direccion)).length;

  const aviso = (
    <>
      {garantia != null && garantia > 0n && (
        <p style={{ fontSize: 15, color: 'var(--texto-2)' }}>
          Se apartan {verPesos(garantia)} como garantía; se te devuelven al terminar.
        </p>
      )}
      {cuota === null && <p role="alert" className="nota">La cuota de este círculo no es válida. Avísanos para revisarlo.</p>}
      {errorGarantia && (
        <p role="alert" className="nota">
          No pudimos calcular la garantía.{' '}
          <button type="button" className="boton boton-texto" onClick={() => void recargarGarantia()}>
            Reintentar
          </button>
        </p>
      )}
      {!errorGarantia && cuota !== null && garantia == null && <p className="nota">Calculando la garantía…</p>}
      {faltaSaldo && (
        <p role="alert" className="nota">
          No te alcanza para la garantía. <Link to="/perfil">Carga pesos de prueba</Link> y vuelve.
        </p>
      )}
    </>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} aria-live="polite">
      {puedeAbrir && (
        <>
          <h2 style={{ fontSize: 22, fontWeight: 700 }}>Ya están todas las personas</h2>
          <p style={{ fontSize: 15, color: 'var(--texto-2)' }}>
            {pendiente !== null ? 'Tu círculo ya se abrió; falta avisar al servidor.' : 'Abre el círculo para que cada quien tome su lugar.'}
          </p>
          {aviso}
          <button type="button" className="boton boton-primario" style={{ height: 52 }} disabled={pendiente === null ? !accionHabilitada : enviando || confirmando} aria-busy={enviando || confirmando} onClick={() => void abrir()}>
            {enviando ? 'Enviando…' : pendiente !== null ? 'Terminar de abrir el círculo' : 'Abrir el círculo'}
          </button>
        </>
      )}

      {!f.soyOrganizador && enRed === null && (
        <>
          <h2 style={{ fontSize: 22, fontWeight: 700 }}>Esperando a que {participantes.find((p) => p.esOrganizador)?.nombre ?? 'quien lo creó'} abra el círculo</h2>
          <p style={{ fontSize: 15, color: 'var(--texto-2)' }}>Esta pantalla se actualiza sola.</p>
        </>
      )}

      {enRed !== null && (
        <>
          <h2 style={{ fontSize: 22, fontWeight: 700 }}>
            {yaEstoy ? 'Ya tomaste tu lugar' : 'Toma tu lugar'}
          </h2>
          <p style={{ fontSize: 15, color: 'var(--texto-2)' }}>
            Han tomado su lugar {tomaron} de {f.integrantes}.
          </p>
          <ul className="lista">
            {participantes.map((p) => (
              <li key={p.id} style={{ minHeight: 48 }}>
                <span className="lista-principal" style={{ flex: 1 }}>
                  {p.esYo ? `${p.nombre} (tú)` : p.nombre}
                </span>
                <span className="lista-secundario">{p.direccion && ocupados.has(p.direccion) ? 'Ya tomó su lugar' : 'Pendiente'}</span>
              </li>
            ))}
          </ul>
          {errorLectura && <p className="nota">No pudimos revisar la red. Lo intentamos de nuevo en un momento.</p>}
          {puedeUnirme && (
            <>
              {aviso}
              <button type="button" className="boton boton-primario" style={{ height: 52 }} disabled={!accionHabilitada} aria-busy={enviando} onClick={() => void tomarLugar()}>
                {enviando ? 'Enviando…' : 'Tomar mi lugar'}
              </button>
            </>
          )}
        </>
      )}

      {mensajeError && (
        <p role="alert" className="nota">
          {mensajeError}
        </p>
      )}
      {hash && (
        <a href={enlaceDeTransaccion(hash)} target="_blank" rel="noopener noreferrer">
          Ver el movimiento en Stellar Expert
        </a>
      )}
    </div>
  );
}
