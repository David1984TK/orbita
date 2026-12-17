import { useState } from 'react';
import { useBilletera } from '../billetera';
import { SinCirculoCompleto, useCirculoEnCurso } from '../componentes/CirculoEnCurso';
import { RecuperaGarantia } from '../componentes/RecuperaGarantia';
import { Cabecera, Marco } from '../componentes/Marco';
import { exigirMismaRonda, useEscritura } from '../hooks/useEscritura';
import { guardarHash } from '../historial';
import { pesosDeUnidades } from '../montos';
import { cobrarTurno } from '../stellar/circulo';
import { enlaceDeTransaccion } from '../stellar/expert';

export function Turno() {
  const r = useCirculoEnCurso();
  const { firmante, recargarSaldo } = useBilletera();
  const escritura = useEscritura();
  const [cobrado, setCobrado] = useState<{ ronda: number; hash: string } | null>(null);
  if (r.fase !== 'listo') return <SinCirculoCompleto r={r} />;
  const c = r.circulo;
  const m = r.modelo;
  const activo = m.estado === 'Activo';
  const yoCobro = m.quienCobra?.esYo ?? false;
  const listoParaCobrar = activo && m.faltan === 0;
  const hash = cobrado?.hash ?? null; // lleva su ronda: el aviso nombra la ronda cobrada
  const faltanRondas = m.miPosicion === null ? 0 : m.miPosicion - m.ronda;

  const cobrar = async () => {
    if (!firmante || c.circuloEnRed === null) return;
    const res = await escritura.ejecutar(async () => {
      const ronda = await exigirMismaRonda(c.circuloEnRed as number, m);
      return { ...(await cobrarTurno(firmante, c.circuloEnRed as number)), ronda };
    });
    if (!res) {
      void r.recargar();
      return;
    }
    guardarHash(c.circuloEnRed, 'cobro', res.ronda, res.hash);
    setCobrado({ ronda: res.ronda, hash: res.hash });
    void recargarSaldo();
    await r.recargar();
  };

  return (
    <Marco>
      <Cabecera sobretitulo={c.nombre} titulo="Tu turno" />

      {m.estado === 'Completado' ? (
        <section className="tarjeta estado-vacio" aria-labelledby="turno-t">
          <h2 id="turno-t" className="subtitulo" style={{ fontSize: 22 }}>
            ¡Terminaron el círculo!
          </h2>
          <p className="nota" style={{ fontSize: 16 }}>
            Las {m.rondas} personas ya cobraron su turno. {m.miPosicion ? `Tu turno fue la ronda ${m.miPosicion}.` : ''}
          </p>
          {hash && (
            <p className="nota" role="status">
              <a href={enlaceDeTransaccion(hash)} target="_blank" rel="noreferrer">
                Ver el último cobro en Stellar Expert
              </a>
            </p>
          )}
        </section>
      ) : (
        <section className="tarjeta" aria-labelledby="turno-t" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 id="turno-t" className="encabezado-seccion">
            Ronda {m.ronda} de {m.rondas}
          </h2>
          <p style={{ fontSize: 18 }}>
            {m.quienCobra ? (
              yoCobro ? (
                <strong>Esta ronda te toca a ti.</strong>
              ) : (
                <>
                  Esta ronda cobra <strong>{m.quienCobra.nombre}</strong>.
                </>
              )
            ) : (
              'Esperando datos del turno.'
            )}
          </p>
          {m.miPosicion !== null && (
            <p className="nota" style={{ fontSize: 16 }}>
              {faltanRondas > 0
                ? `Tu turno es en la ronda ${m.miPosicion} (faltan ${faltanRondas} ${faltanRondas === 1 ? 'ronda' : 'rondas'}).`
                : faltanRondas === 0
                  ? `Tu turno es esta ronda (la ${m.miPosicion}).`
                  : `Tu turno ya pasó: fue la ronda ${m.miPosicion}.`}
            </p>
          )}
          <p className="nota" style={{ fontSize: 16 }}>
            Quien cobra recibe aproximadamente {pesosDeUnidades(m.neto)}: el bote de {pesosDeUnidades(m.bote)} menos 1% de comisión.
          </p>
          <p className="nota" style={{ fontSize: 16 }}>
            {listoParaCobrar ? 'Ya aportaron todas las personas: se puede cobrar el bote.' : `Faltan ${m.faltan} de ${m.rondas} aportaciones para poder cobrar.`}
          </p>

          {listoParaCobrar && (
            <>
              <button type="button" className={`boton boton-ancho ${yoCobro ? 'boton-primario' : 'boton-oscuro'}`} disabled={escritura.enviando || !firmante} onClick={() => void cobrar()}>
                {escritura.enviando ? 'Enviando…' : yoCobro ? 'Cobrar el bote' : `Cobrar el bote para ${m.quienCobra?.nombre ?? 'quien le toca'}`}
              </button>
              {!yoCobro && (
                <p className="nota" style={{ fontSize: 14 }}>
                  El dinero llega a la cuenta de {m.quienCobra?.nombre ?? 'quien le toca'}, no a la tuya. Úsalo solo si esa persona aún no cobra: así el círculo sigue avanzando.
                </p>
              )}
            </>
          )}
          {escritura.error && (
            <p role="alert" className="campo-ayuda" style={{ fontSize: 14 }}>
              {escritura.error}
            </p>
          )}
          {hash && (
            <p className="nota" role="status">
              Listo, se cobró el bote de la ronda {(cobrado?.ronda ?? 0) + 1}.{' '}
              <a href={enlaceDeTransaccion(hash)} target="_blank" rel="noreferrer">
                Ver en Stellar Expert
              </a>
            </p>
          )}
        </section>
      )}
      <RecuperaGarantia circuloEnRed={c.circuloEnRed} modelo={m} recargar={r.recargar} />
    </Marco>
  );
}
