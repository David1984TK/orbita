// Íconos de trazo, dibujados a mano en el estilo de los símbolos de Apple.
// Siempre decorativos: el texto de al lado (o el aria-label del botón) dice qué
// hacen, así que el SVG lleva aria-hidden.

import type { ReactNode } from 'react';

export type NombreIcono =
  | 'circulo'
  | 'grupo'
  | 'turno'
  | 'historial'
  | 'mas'
  | 'menos'
  | 'campana'
  | 'compartir'
  | 'cerrar'
  | 'atras'
  | 'adelante'
  | 'abajo'
  | 'palomita'
  | 'escudo'
  | 'rostro'
  | 'persona'
  | 'agregarInicio'
  | 'llave'
  | 'alerta';

const trazos: Record<NombreIcono, ReactNode> = {
  circulo: (
    <>
      <circle cx="12" cy="13" r="7" />
      <circle cx="16.5" cy="5.5" r="2" fill="currentColor" />
    </>
  ),
  grupo: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 19c.8-3.3 3.2-5 6-5s5.2 1.7 6 5" />
      <circle cx="17" cy="9" r="2.6" />
      <path d="M16 14.2c2.4.2 4.2 1.8 4.9 4.8" />
    </>
  ),
  turno: <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14" />,
  historial: (
    <>
      <path d="M4 16a8 8 0 0 1 16 0" />
      <path d="M12 16l4-5" />
    </>
  ),
  mas: <path d="M12 5v14M5 12h14" />,
  menos: <path d="M5 12h14" />,
  campana: (
    <>
      <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
    </>
  ),
  compartir: (
    <>
      <path d="M12 15V4M8 7.5 12 4l4 3.5" />
      <path d="M7 11H6a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7a1 1 0 0 0-1-1h-1" />
    </>
  ),
  cerrar: <path d="M6 6l12 12M18 6 6 18" />,
  atras: <path d="m14 7-5 5 5 5" />,
  adelante: <path d="m10 7 5 5-5 5" />,
  abajo: <path d="m7 10 5 5 5-5" />,
  palomita: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  escudo: <path d="M12 3.5 5 6v5.5c0 4.3 2.9 7.6 7 9 4.1-1.4 7-4.7 7-9V6z" />,
  rostro: (
    <>
      <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" />
      <path d="M9 9.5v1M15 9.5v1M12 9.5v3.5h-1M9.5 15.5c1.4 1.2 3.6 1.2 5 0" />
    </>
  ),
  persona: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20c1-3.6 3.8-5.5 7-5.5s6 1.9 7 5.5" />
    </>
  ),
  agregarInicio: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="M12 8v8M8 12h8" />
    </>
  ),
  llave: (
    <>
      <circle cx="8" cy="12" r="3.5" />
      <path d="M11.5 12H20M17 12v3M20 12v2" />
    </>
  ),
  alerta: (
    <>
      <path d="M12 3.5 5 6v5.5c0 4.3 2.9 7.6 7 9 4.1-1.4 7-4.7 7-9V6z" />
      <path d="M12 9v4M12 16v.5" />
    </>
  ),
};

type Props = {
  nombre: NombreIcono;
  tamano?: number;
  grosor?: number;
  color?: string;
};

export function Icono({ nombre, tamano = 22, grosor = 1.8, color = 'currentColor' }: Props) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={grosor}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {trazos[nombre]}
    </svg>
  );
}
