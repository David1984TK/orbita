import { SinCirculoCompleto, useCirculoEnCurso } from '../componentes/CirculoEnCurso';
import { Cabecera, Marco } from '../componentes/Marco';
import { leerHashes } from '../historial';
import { pesosDeUnidades } from '../montos';
import { enlaceDeTransaccion } from '../stellar/expert';
import type { TipoPago } from '../stellar/circulo';

const TEXTO_DE_PAGO: Record<TipoPago, { texto: string; chip: string }> = {
  ATiempo: { texto: 'A tiempo', chip: 'chip-exito' },
  Tarde: { texto: 'Con retraso', chip: 'chip-ambar' },
  Cubierto: { texto: 'Cubierto con tu garantía', chip: 'chip-atraso' },
};

export function Historial() {
  const r = useCirculoEnCurso({ historial: true });
  if (r.fase !== 'listo') return <SinCirculoCompleto r={r} />;
  const c = r.circulo;
  const m = r.modelo;
  const hashes = c.circuloEnRed !== null ? leerHashes(c.circuloEnRed) : { aportes: {}, cobros: {}, garantias: {} };
  const rondas = Array.from({ length: m.estado === 'Completado' ? m.rondas : m.ronda }, (_, i) => i);

  return (
    <Marco>
      <Cabecera sobretitulo={c.nombre} titulo="Mi historial" />
      {m.estado === 'Completado' && (
        <p className="nota" style={{ fontSize: 16 }}>
          ¡Terminaron el círculo! Así quedó tu historial ronda por ronda.
        </p>
      )}
      <section className="tarjeta" aria-labelledby="hist-t" style={{ padding: '8px 24px' }}>
        <h2 id="hist-t" className="solo-lector">
          Rondas del círculo
        </h2>
        <ul className="lista">
          {rondas.map((ronda) => {
            const quien = m.integrantes.find((i) => i.posicion === ronda + 1);
            const pago = m.misPagos[ronda] ?? null;
            const actual = m.estado === 'Activo' && ronda === m.rondaBase;
            const hashAporte = hashes.aportes[String(ronda)];
            const hashCobro = hashes.cobros[String(ronda)];
            const estado = pago === 'no_leido' ? { texto: 'No se pudo leer, reintentando', chip: 'chip-neutro' } : pago ? TEXTO_DE_PAGO[pago] : { texto: actual ? 'Pendiente' : 'Sin aporte', chip: actual ? 'chip-ambar' : 'chip-neutro' };
            return (
              <li key={ronda} style={{ minHeight: 64 }}>
                <span className="lista-texto">
                  <span className="lista-principal">Ronda {ronda + 1}</span>
                  <span className="lista-secundario">
                    {quien ? `${actual ? 'Cobra' : 'Cobró'} ${quien.esYo ? 'tú' : quien.nombre}` : ''}
                    {quien ? ' · ' : ''}
                    Tu aportación: {pesosDeUnidades(m.cuota)}
                  </span>
                  {(hashAporte || hashCobro) && (
                    <span className="lista-secundario">
                      {hashAporte && (
                        <a href={enlaceDeTransaccion(hashAporte)} target="_blank" rel="noreferrer">
                          Ver mi aporte en Stellar Expert
                        </a>
                      )}
                      {hashAporte && hashCobro ? ' · ' : ''}
                      {hashCobro && (
                        <a href={enlaceDeTransaccion(hashCobro)} target="_blank" rel="noreferrer">
                          Ver el cobro en Stellar Expert
                        </a>
                      )}
                    </span>
                  )}
                </span>
                <span className={`chip ${estado.chip}`}>{estado.texto}</span>
              </li>
            );
          })}
        </ul>
      </section>
      {m.miDireccion && hashes.garantias[m.miDireccion] && (
        <p className="nota" style={{ fontSize: 15 }}>
          Recuperaste tu garantía.{' '}
          <a href={enlaceDeTransaccion(hashes.garantias[m.miDireccion])} target="_blank" rel="noreferrer">
            Ver el cierre en Stellar Expert
          </a>
        </p>
      )}
      <p className="nota" style={{ color: 'var(--texto-2)' }}>
        Los enlaces a Stellar Expert aparecen para lo que hiciste desde este navegador.
      </p>
    </Marco>
  );
}
