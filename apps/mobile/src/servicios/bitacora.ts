// Línea de bitácora de una firma de prueba. Formato:
// fecha ISO | dispositivo | resultado | hash
// Sirve para registrar las firmas de la Parte 4 del roadmap.
import { Platform } from 'react-native';

export interface EntradaDeBitacora {
  fecha: Date;
  dispositivo: string;
  resultado: 'ok' | 'error';
  hash?: string;
}

export function descripcionDelDispositivo(): string {
  const constantes = Platform.constants as { Model?: string; model?: string } | undefined;
  const modelo = constantes?.Model ?? constantes?.model;
  return [Platform.OS, String(Platform.Version), modelo].filter(Boolean).join(' ');
}

export function lineaDeBitacora(e: EntradaDeBitacora): string {
  return [e.fecha.toISOString(), e.dispositivo, e.resultado, e.hash ?? '-'].join(' | ');
}
