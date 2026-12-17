// Comparte un texto con el cuadro de compartir del sistema: la persona elige la
// aplicación (WhatsApp, correo…). No usa el servidor y no le cuesta a Órbita.

import { Share } from 'react-native';

export type ResultadoDeCompartir = 'compartido' | 'cancelado';

export type Compartir = {
  /**
   * Abre el cuadro de compartir con el texto. Devuelve `cancelado` si la persona
   * lo cerró sin mandar nada; lanza un error si no se pudo abrir.
   */
  compartir(texto: string): Promise<ResultadoDeCompartir>;
};

export function crearCompartir(): Compartir {
  return {
    async compartir(texto) {
      const resultado = await Share.share({ message: texto });
      return resultado.action === Share.dismissedAction ? 'cancelado' : 'compartido';
    },
  };
}
