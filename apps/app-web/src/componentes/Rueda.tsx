// La rueda: contesta de un vistazo en qué semana vamos y cuándo me toca.
// Cobalto = semanas que ya pasaron (el grupo); ámbar = tu turno.

type Props = {
  semanas: number;
  actual: number;
  miTurno: number;
  tamano?: number;
};

export function Rueda({ semanas, actual, miTurno, tamano = 260 }: Props) {
  const centro = 130;
  const radio = 104;
  const circunferencia = 2 * Math.PI * radio;
  const avance = ((actual - 1) / semanas) * circunferencia;
  const puntos = Array.from({ length: semanas }, (_, i) => {
    const angulo = (-90 + (360 / semanas) * i) * (Math.PI / 180);
    return {
      semana: i + 1,
      x: centro + radio * Math.cos(angulo),
      y: centro + radio * Math.sin(angulo),
    };
  });
  const faltan = miTurno - actual;

  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 260 260"
      role="img"
      aria-label={`Semana ${actual} de ${semanas}. Tu turno es la semana ${miTurno}${faltan > 0 ? `, faltan ${faltan} semanas` : ''}.`}
      style={{ flex: '0 0 auto', maxWidth: '100%', height: 'auto' }}
    >
      <circle cx={centro} cy={centro} r={radio} fill="none" stroke="var(--riel)" strokeWidth="10" />
      <circle
        cx={centro}
        cy={centro}
        r={radio}
        fill="none"
        stroke="var(--cobalto)"
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${avance} ${circunferencia}`}
        transform={`rotate(-90 ${centro} ${centro})`}
      />
      {puntos.map((p) => {
        if (p.semana === miTurno) {
          return <circle key={p.semana} cx={p.x} cy={p.y} r="11" fill="var(--ambar)" stroke="#fff" strokeWidth="3" />;
        }
        if (p.semana === actual) {
          return (
            <g key={p.semana}>
              <circle cx={p.x} cy={p.y} r="15" fill="rgba(47,75,216,0.16)" />
              <circle cx={p.x} cy={p.y} r="9.5" fill="var(--cobalto)" stroke="#fff" strokeWidth="3" />
            </g>
          );
        }
        if (p.semana < actual) {
          return <circle key={p.semana} cx={p.x} cy={p.y} r="7" fill="var(--cobalto)" />;
        }
        return <circle key={p.semana} cx={p.x} cy={p.y} r="6" fill="#fff" stroke="#C9CEDD" strokeWidth="2.5" />;
      })}
      <text x={centro} y="112" textAnchor="middle" fontSize="15" fill="var(--texto-2)">
        Semana
      </text>
      <text x={centro} y="158" textAnchor="middle" fontSize="52" fontWeight="700" fill="var(--tinta)" letterSpacing="-1">
        {actual}
      </text>
      <text x={centro} y="182" textAnchor="middle" fontSize="15" fill="var(--texto-2)">
        de {semanas}
      </text>
    </svg>
  );
}

/** Rueda chica para las tarjetas de "Mis círculos". */
export function RuedaChica({ semanas, actual, miTurno }: Omit<Props, 'tamano'>) {
  const radio = 26;
  const circunferencia = 2 * Math.PI * radio;
  const angulo = (-90 + (360 / semanas) * (miTurno - 1)) * (Math.PI / 180);
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true" style={{ flex: '0 0 64px' }}>
      <circle cx="32" cy="32" r={radio} fill="none" stroke="var(--riel)" strokeWidth="7" />
      <circle
        cx="32"
        cy="32"
        r={radio}
        fill="none"
        stroke="var(--cobalto)"
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray={`${((actual - 1) / semanas) * circunferencia} ${circunferencia}`}
        transform="rotate(-90 32 32)"
      />
      <circle cx={32 + radio * Math.cos(angulo)} cy={32 + radio * Math.sin(angulo)} r="5" fill="var(--ambar)" stroke="#fff" strokeWidth="2" />
    </svg>
  );
}

/** Medidor de media luna para el historial. */
export function Medidor({ valor, maximo }: { valor: number; maximo: number }) {
  const largo = Math.PI * 110;
  const fraccion = Math.min(1, Math.max(0, valor / maximo));
  return (
    <svg width="280" height="170" viewBox="0 0 280 170" role="img" aria-label={`${valor} de ${maximo.toLocaleString('es-MX')} puntos`} style={{ flex: '0 0 auto', maxWidth: '100%', height: 'auto' }}>
      <path d="M30 150 A110 110 0 0 1 250 150" fill="none" stroke="var(--riel)" strokeWidth="18" strokeLinecap="round" />
      <path
        d="M30 150 A110 110 0 0 1 250 150"
        fill="none"
        stroke="var(--cobalto)"
        strokeWidth="18"
        strokeLinecap="round"
        strokeDasharray={`${fraccion * largo} ${largo + 50}`}
      />
      <text x="140" y="128" textAnchor="middle" fontSize="48" fontWeight="700" fill="var(--tinta)" letterSpacing="-1">
        {valor}
      </text>
      <text x="140" y="154" textAnchor="middle" fontSize="15" fill="var(--texto-2)">
        de {maximo.toLocaleString('es-MX')}
      </text>
    </svg>
  );
}
