import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { desgloseDeAporte, PORCENTAJE_DE_COMISION } from '@dominio/aporte';
import { MAX_INTEGRANTES, MAX_NOMBRE, MIN_INTEGRANTES } from '@dominio/nuevoCirculo';
import { COMISION_DE_RETIRO, desgloseDeRetiro, PORCENTAJE_COMISION_ORBITA } from '@dominio/retiro';
import { api, ErrorApi } from '../api';
import { Icono } from '../componentes/Icono';
import { Cabecera, Marco } from '../componentes/Marco';
import { pesos } from '../dinero';
import { useSesion } from '../sesion';

const CUOTAS = [300, 500, 600, 1000];

export function NuevoCirculo() {
  const navegar = useNavigate();
  const { recargarCirculos } = useSesion();
  const [nombre, setNombre] = useState('');
  const [creando, setCreando] = useState(false);
  const [errorApi, setErrorApi] = useState<string | null>(null);
  const [integrantes, setIntegrantes] = useState(6);
  const [cuota, setCuota] = useState(1000);
  const [intentado, setIntentado] = useState(false);

  const aporte = desgloseDeAporte(cuota);
  const retiro = desgloseDeRetiro(cuota * integrantes, 'pesos');
  const nombreLimpio = nombre.trim();
  const errorNombre = intentado && nombreLimpio.length === 0 ? 'Ponle un nombre a tu círculo.' : null;

  const crear = async () => {
    setIntentado(true);
    setErrorApi(null);
    if (nombreLimpio.length === 0 || creando) return;
    setCreando(true);
    try {
      const circulo = await api.crearCirculo({ nombre: nombreLimpio, integrantes, cuota, moneda: 'pesos' });
      await recargarCirculos();
      navegar(`/circulos/${circulo.id}`);
    } catch (e) {
      setErrorApi(e instanceof ErrorApi ? e.mensaje : 'Algo salió mal. Intenta de nuevo.');
      setCreando(false);
    }
  };

  return (
    <Marco>
      <Cabecera titulo="Nuevo círculo" volverA={{ a: '/circulos', etiqueta: 'Volver a Mis círculos' }} />

      <div className="fila" style={{ alignItems: 'flex-start' }}>
        <form
          className="tarjeta"
          style={{ flex: '3 1 420px', display: 'flex', flexDirection: 'column', gap: 24 }}
          onSubmit={(e) => {
            e.preventDefault();
            void crear();
          }}
          noValidate
        >
          <label className="campo">
            Nombre del círculo
            <span className="campo-caja campo-gris">
              <input
                type="text"
                value={nombre}
                maxLength={MAX_NOMBRE}
                onChange={(e) => setNombre(e.target.value)}
                aria-invalid={errorNombre ? true : undefined}
                aria-describedby={errorNombre ? 'error-nombre' : undefined}
                placeholder="Los del mercado"
              />
            </span>
            {errorNombre && (
              <span id="error-nombre" className="campo-ayuda">
                {errorNombre}
              </span>
            )}
          </label>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <p id="int-t" style={{ fontSize: 15, fontWeight: 600 }}>
                Integrantes
              </p>
              <p style={{ marginTop: 2, fontSize: 14, color: 'var(--texto-2)' }}>
                De {MIN_INTEGRANTES} a {MAX_INTEGRANTES} personas, contándote
              </p>
            </div>
            <div className="contador" role="group" aria-labelledby="int-t">
              <button type="button" aria-label="Menos integrantes" disabled={integrantes <= MIN_INTEGRANTES} onClick={() => setIntegrantes((n) => Math.max(MIN_INTEGRANTES, n - 1))}>
                <Icono nombre="menos" tamano={18} grosor={2.2} />
              </button>
              <output aria-live="polite">{integrantes}</output>
              <button type="button" aria-label="Más integrantes" disabled={integrantes >= MAX_INTEGRANTES} onClick={() => setIntegrantes((n) => Math.min(MAX_INTEGRANTES, n + 1))}>
                <Icono nombre="mas" tamano={18} grosor={2.2} />
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p id="cuota-t" style={{ fontSize: 15, fontWeight: 600 }}>
              Cuota de cada semana
            </p>
            <div className="segmentado" role="radiogroup" aria-labelledby="cuota-t">
              {CUOTAS.map((v) => (
                <button key={v} type="button" role="radio" aria-checked={cuota === v} onClick={() => setCuota(v)}>
                  {pesos(v)}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p id="moneda-t" style={{ fontSize: 15, fontWeight: 600 }}>
              En qué se ahorra
            </p>
            <div className="segmentado" role="radiogroup" aria-labelledby="moneda-t">
              <button type="button" role="radio" aria-checked="true">
                Pesos
              </button>
              <button type="button" role="radio" aria-checked="false" disabled>
                Dólares · próximamente
              </button>
            </div>
          </div>
        </form>

        <aside className="vidrio" aria-labelledby="resumen-t" style={{ flex: '2 1 300px', borderRadius: 24, padding: 28, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 id="resumen-t" className="subtitulo">
            Así queda
          </h2>
          <dl className="desglose" aria-live="polite">
            <dt style={{ color: 'var(--texto-3)' }}>Cada quien aporta</dt>
            <dd style={{ fontWeight: 600 }}>{pesos(cuota)} por semana</dd>
            <dt style={{ color: 'var(--texto-3)' }}>Dura</dt>
            <dd style={{ fontWeight: 600 }}>{integrantes} semanas</dd>
            <dt style={{ color: 'var(--texto-3)' }}>Bote de cada turno</dt>
            <dd style={{ fontWeight: 600 }}>{pesos(retiro.bote)}</dd>
            <dt style={{ color: 'var(--texto-3)' }}>Quien cobra recibe</dt>
            <dd style={{ fontSize: 20, fontWeight: 700 }}>{pesos(retiro.recibes)}</dd>
          </dl>
          <p className="nota" style={{ fontSize: 13 }}>
            Con cada aporte se suma {pesos(aporte.comision, true)} de comisión ({PORCENTAJE_DE_COMISION}%). Al cobrar se restan {pesos(retiro.comisionOrbita)} (
            {PORCENTAJE_COMISION_ORBITA}%) y {pesos(COMISION_DE_RETIRO)} del envío al banco.
          </p>
          <div style={{ flex: 1 }} />
          {errorApi && (
            <p role="alert" className="campo-ayuda">
              {errorApi}
            </p>
          )}
          <button type="button" className="boton boton-primario" onClick={() => void crear()} disabled={creando} aria-busy={creando}>
            {creando ? 'Creando…' : 'Crear e invitar'}
          </button>
          <p className="nota-chica" style={{ marginTop: -6, color: 'var(--texto-3)' }}>
            Se comparte por WhatsApp con un enlace
          </p>
        </aside>
      </div>
    </Marco>
  );
}
