// Errores del contrato del círculo (#n) traducidos a mensajes para quien nunca
// oyó hablar de "blockchain". Fuente: contracts/contracts/circulo/src/lib.rs.

export const MENSAJES_CIRCULO: Record<number, { codigo: string; mensaje: string }> = {
  1: { codigo: 'NoExiste', mensaje: 'Este círculo no existe. Revisa el enlace de la invitación.' },
  2: { codigo: 'TamanoInvalido', mensaje: 'El número de integrantes no es válido para un círculo.' },
  3: { codigo: 'CuotaInvalida', mensaje: 'La cuota no es válida. Prueba con otro monto.' },
  4: { codigo: 'PosicionInvalida', mensaje: 'Ese lugar en la rueda no existe en este círculo.' },
  5: { codigo: 'PosicionOcupada', mensaje: 'Ese lugar en la rueda ya lo tiene otra persona. Elige otro.' },
  6: { codigo: 'YaEsIntegrante', mensaje: 'Ya formas parte de este círculo.' },
  7: { codigo: 'NoEsIntegrante', mensaje: 'No formas parte de este círculo.' },
  8: { codigo: 'NoEstaFormando', mensaje: 'Este círculo ya empezó y no admite cambios de integrantes.' },
  9: { codigo: 'NoEstaActivo', mensaje: 'Este círculo todavía no empieza o ya terminó.' },
  10: { codigo: 'YaAporto', mensaje: 'Ya hiciste tu aportación de esta ronda.' },
  11: { codigo: 'FaltanAportes', mensaje: 'Todavía faltan aportaciones en esta ronda. Cuando todos aporten se puede cobrar.' },
  12: { codigo: 'TodaviaNoVence', mensaje: 'Todavía no llega la fecha límite de esta ronda.' },
  13: { codigo: 'TieneDeuda', mensaje: 'Tienes una deuda pendiente en este círculo. Ponte al corriente primero.' },
  14: { codigo: 'ComisionInvalida', mensaje: 'La configuración del servicio no es válida. Avísanos para arreglarlo.' },
  15: { codigo: 'NoEstaCompletado', mensaje: 'Este círculo todavía no termina.' },
  16: { codigo: 'YaCerrado', mensaje: 'Tu cuenta en este círculo ya estaba cerrada.' },
};

export class ErrorDeOrbita extends Error {
  constructor(
    public readonly codigo: string,
    mensaje: string,
    public readonly numero?: number,
    public readonly detalle?: string,
  ) {
    super(mensaje);
    this.name = 'ErrorDeOrbita';
  }
}

/** Convierte cualquier fallo (simulación, envío, red) en un ErrorDeOrbita legible. */
export function traducirError(causa: unknown): ErrorDeOrbita {
  if (causa instanceof ErrorDeOrbita) return causa;
  const texto = causa instanceof Error ? causa.message : String(causa);
  const m = /Error\(Contract, #(\d+)\)/.exec(texto);
  if (m) {
    const n = Number(m[1]);
    const conocido = MENSAJES_CIRCULO[n];
    if (conocido) return new ErrorDeOrbita(conocido.codigo, conocido.mensaje, n, texto);
    return new ErrorDeOrbita('Contrato', 'No se pudo completar la operación. Intenta de nuevo en un momento.', n, texto);
  }
  if (/insufficient|underfunded|balance/i.test(texto)) {
    return new ErrorDeOrbita('SaldoInsuficiente', 'No tienes saldo suficiente para esta aportación.', undefined, texto);
  }
  if (/Failed to fetch|NetworkError|network|ECONN|ENOTFOUND/i.test(texto)) {
    return new ErrorDeOrbita('Red', 'No hay conexión. Revisa tu internet e inténtalo otra vez.', undefined, texto);
  }
  if (/tiempo|timeout/i.test(texto)) {
    return new ErrorDeOrbita('TiempoAgotado', 'La operación tardó demasiado. Revisa tu círculo antes de repetirla.', undefined, texto);
  }
  return new ErrorDeOrbita('Desconocido', 'Algo salió mal. Intenta de nuevo en un momento.', undefined, texto);
}
