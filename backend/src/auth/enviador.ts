// Cómo llega el código a la persona. Es una pieza intercambiable: el servidor
// no sabe si el mensaje sale por WhatsApp, por consola o a una lista de pruebas.

export type Enviador = {
  /** Manda el código al teléfono (formato +52XXXXXXXXXX). Lanza un error si no se pudo. */
  enviarCodigo(telefono: string, codigo: string): Promise<void>;
};

export class SinProveedorDeCodigos extends Error {
  constructor() {
    super('No hay un proveedor configurado para mandar códigos.');
  }
}

/** "+52 55 •••• 5678": para logs y mensajes, nunca el número completo. */
export function enmascarar(telefono: string): string {
  const digitos = telefono.replace(/\D/g, '');
  if (digitos.length < 10) return '••••';
  const ultimos = digitos.slice(-10);
  return `+${digitos.slice(0, digitos.length - 10)} ${ultimos.slice(0, 2)} •••• ${ultimos.slice(-4)}`;
}

/** Solo desarrollo: escribe el código en la consola del servidor. */
export const enConsola: Enviador = {
  async enviarCodigo(telefono, codigo) {
    console.log(`[código de WhatsApp] ${enmascarar(telefono)} → ${codigo}`);
  },
};

/**
 * Producción sin proveedor configurado: falla en vez de aceptar cualquier cosa,
 * igual que las versiones "sin servidor" de apps/mobile/src/servicios.
 */
export const sinProveedor: Enviador = {
  async enviarCodigo() {
    throw new SinProveedorDeCodigos();
  },
};

/** Para las pruebas: guarda lo que se habría mandado. */
export function enMemoria(): Enviador & { enviados: { telefono: string; codigo: string }[] } {
  const enviados: { telefono: string; codigo: string }[] = [];
  return {
    enviados,
    async enviarCodigo(telefono, codigo) {
      enviados.push({ telefono, codigo });
    },
  };
}
