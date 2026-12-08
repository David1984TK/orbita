// El símbolo de Órbita: una Ó cuyo acento es el turno (el punto ámbar).

export function Simbolo({ tamano = 32 }: { tamano?: number }) {
  return (
    <svg viewBox="0 0 1024 1024" width={tamano} height={tamano} aria-hidden="true" focusable="false">
      <rect width="1024" height="1024" rx="230" fill="#2F4BD8" />
      <g transform="translate(215.04 215.04) scale(5.9392)">
        <circle cx="50" cy="62" r="27" fill="none" stroke="#fff" strokeWidth="15" />
        <circle cx="66" cy="15" r="9.5" fill="#FFC24D" />
      </g>
    </svg>
  );
}

/** Las luces y órbitas del fondo, detrás del vidrio. Puramente decorativas. */
export function Fondo() {
  return (
    <div className="fondo" aria-hidden="true">
      <div className="fondo-luz fondo-luz-1" />
      <div className="fondo-luz fondo-luz-2" />
      <svg className="fondo-orbitas" width="1400" height="1400" viewBox="0 0 1400 1400" fill="none" stroke="rgba(47,75,216,0.10)" strokeWidth="1.5">
        <circle cx="700" cy="700" r="420" />
        <circle cx="700" cy="700" r="560" />
      </svg>
    </div>
  );
}
