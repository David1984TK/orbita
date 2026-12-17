// Al terminar el círculo, las garantías siguen bloqueadas hasta que alguien
// llama a `cerrar_integrante`. Aquí vive el botón para recuperarla (propia) y el
// gancho para cerrar la de otra persona desde El grupo.

import { useState } from 'react';
import { useBilletera } from '../billetera';
import { exigirNoCerrado, useEscritura } from '../hooks/useEscritura';
import type { ModeloEnRed } from '../hooks/useCirculoEnRed';
import { guardarHash, leerHashes } from '../historial';
import { pesosDeUnidades } from '../montos';
import { cerrarIntegrante } from '../stellar/circulo';
import { enlaceDeTransaccion } from '../stellar/expert';

/** Cierra la parte de `direccion` (relee antes: si ya estaba cerrada no envía). Devuelve el hash o `null`. */
export function useCierre(circuloEnRed: number | null, recargar: () => Promise<void>) {
  const { firmante, recargarSaldo } = useBilletera();
  const escritura = useEscritura();
  const [hash, setHash] = useState<string | null>(null);
  // Direcciones cerradas desde aquí: el botón sigue apagado hasta que el refresco lo confirme.
  const [enviadas, setEnviadas] = useState<string[]>([]);

  const cerrar = async (direccion: string) => {
    if (!firmante || circuloEnRed === null) return;
    const res = await escritura.ejecutar(async () => {
      await exigirNoCerrado(circuloEnRed, direccion);
      return cerrarIntegrante(firmante, circuloEnRed, direccion);
    });
    if (!res) {
      void recargar();
      return;
    }
    guardarHash(circuloEnRed, 'garantia', direccion, res.hash);
    setHash(res.hash);
    setEnviadas((e) => [...e, direccion]);
    void recargarSaldo();
    await recargar();
  };
  return { cerrar, enviando: escritura.enviando, error: escritura.error, hash, puede: firmante !== null, yaCerro: (d: string) => enviadas.includes(d) };
}

export function RecuperaGarantia({ circuloEnRed, modelo: m, recargar }: { circuloEnRed: number | null; modelo: ModeloEnRed; recargar: () => Promise<void> }) {
  const c = useCierre(circuloEnRed, recargar);
  if (m.estado !== 'Completado' || !m.miDireccion) return null;
  const guardado = circuloEnRed !== null ? leerHashes(circuloEnRed).garantias[m.miDireccion] : undefined;
  const hash = c.hash ?? guardado ?? null;

  const devuelta = m.miGarantia !== null && m.miDeuda !== null ? m.miGarantia - (m.miDeuda < m.miGarantia ? m.miDeuda : m.miGarantia) : 0n;

  return (
    <section className="tarjeta" aria-labelledby="garantia-t" style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h2 id="garantia-t" className="encabezado-seccion">
        Recupera tu garantía
      </h2>
      {m.miCerrado === null && <p className="nota">No se pudo leer el estado de tu garantía, reintentando.</p>}
      {m.miCerrado === true && (
        <p className="nota" role="status">
          {c.hash ? 'Listo, tu garantía volvió a tu saldo.' : 'Ya recuperaste tu garantía.'}{' '}
          {hash && (
            <a href={enlaceDeTransaccion(hash)} target="_blank" rel="noreferrer">
              Ver en Stellar Expert
            </a>
          )}
        </p>
      )}
      {m.miCerrado === false && c.yaCerro(m.miDireccion) && (
        <p className="nota" role="status">
          Listo, tu garantía volvió a tu saldo. Confirmando…{' '}
          {c.hash && (
            <a href={enlaceDeTransaccion(c.hash)} target="_blank" rel="noreferrer">
              Ver en Stellar Expert
            </a>
          )}
        </p>
      )}
      {m.miCerrado === false && !c.yaCerro(m.miDireccion) && (
        <>
          <p style={{ fontSize: 17 }}>
            {m.miGarantia === null
              ? 'No se pudo leer cuánto tienes apartado, reintentando.'
              : m.miGarantia === 0n
                ? 'No apartaste garantía; cierra tu parte para sumar el bono de círculo completado.'
                : m.miDeuda === null
                  ? 'Se te devuelve tu garantía, menos cualquier deuda pendiente.'
                  : devuelta > 0n
                    ? `Se te devuelven ${pesosDeUnidades(devuelta)}${m.miDeuda > 0n ? ' (ya descontada tu deuda)' : ''}.`
                    : 'Tu garantía se usa para cubrir tu deuda; cierra tu parte de todos modos para dejar el círculo en orden.'}
          </p>
          <button type="button" className="boton boton-primario boton-ancho" disabled={c.enviando || !c.puede} onClick={() => void c.cerrar(m.miDireccion as string)}>
            {c.enviando ? 'Enviando…' : 'Recuperar mi garantía'}
          </button>
        </>
      )}
      {c.error && (
        <p role="alert" className="campo-ayuda" style={{ fontSize: 14 }}>
          {c.error}
        </p>
      )}
    </section>
  );
}
