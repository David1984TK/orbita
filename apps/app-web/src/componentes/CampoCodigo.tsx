// El código de 6 números. Es un solo <input> real (así funcionan pegar el
// código, el autollenado del teléfono y el lector de pantalla) dibujado encima
// de seis casillas.

import { useState } from 'react';
import { LARGO_CODIGO, normalizarCodigo } from '@dominio/codigo';

type Props = {
  valor: string;
  onCambio: (valor: string) => void;
  etiqueta: string;
};

export function CampoCodigo({ valor, onCambio, etiqueta }: Props) {
  const [enfocado, setEnfocado] = useState(false);
  const casillas = Array.from({ length: LARGO_CODIGO }, (_, i) => valor[i] ?? '');
  const activa = Math.min(valor.length, LARGO_CODIGO - 1);

  return (
    <div style={{ position: 'relative' }}>
      <div className="codigo" aria-hidden="true">
        {casillas.map((d, i) => (
          <span
            key={i}
            style={{
              height: 60,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 14,
              background: '#fff',
              border: enfocado && i === activa ? '2px solid var(--cobalto)' : '1px solid #dee0e7',
              fontSize: 26,
              fontWeight: 600,
            }}
          >
            {d}
          </span>
        ))}
      </div>
      <input
        aria-label={etiqueta}
        value={valor}
        onChange={(e) => onCambio(normalizarCodigo(e.target.value))}
        onFocus={() => setEnfocado(true)}
        onBlur={() => setEnfocado(false)}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={LARGO_CODIGO + 2}
        autoFocus
        style={{ position: 'absolute', inset: 0, width: '100%', opacity: 0, fontSize: 16, caretColor: 'transparent' }}
      />
    </div>
  );
}
