// Lo que dice el contrato `circulo` sobre un círculo, ya armado para las
// pantallas (Mi círculo, Tu turno, El grupo, Mi historial). Se refresca solo
// cada ~10 s mientras la pestaña está a la vista.

import { useBilletera } from '../billetera';
import { leerGarantiaBloqueada } from '../stellar/garantia';
import { ErrorApi, type DetalleDeCirculo } from '../api';
import { useCarga } from './useCarga';
import {
  estaCerrado,
  leerCirculo,
  leerIntegrante,
  leerPago,
  pendientes as leerPendientes,
  vencimiento as leerVencimiento,
  type EstadoCirculo,
  type TipoPago,
} from '../stellar/circulo';
import { traducirError } from '../stellar/errores';

const CADA_MS = 10_000;
/** Comisión de cobro del contrato (100 bps). Se muestra como aproximada. */
const COMISION_COBRO_BPS = 100n;

export interface PersonaDeRonda {
  direccion: string;
  nombre: string;
  esYo: boolean;
}

export interface IntegranteEnRed extends PersonaDeRonda {
  /** Lugar en la rueda, 1..n (ronda en la que cobra). */
  posicion: number;
  /** Si ya aportó en la ronda actual. */
  aporto: boolean;
  /** Con el círculo `Completado`: si ya cerró su parte (garantía devuelta); `null` = no se pudo leer o no aplica. */
  cerrado: boolean | null;
  /** Si es quien cobra la ronda actual. */
  cobraAhora: boolean;
}

export interface ModeloEnRed {
  estado: EstadoCirculo;
  /** Ronda actual, 1..n (al terminar, n). */
  ronda: number;
  /** Ronda del contrato en base cero. */
  rondaBase: number;
  rondas: number;
  /** En unidades mínimas. */
  cuota: bigint;
  bote: bigint;
  /** Bote menos la comisión de cobro (aproximado: no descuenta deudas). */
  neto: bigint;
  /** Fecha límite de la ronda, segundos Unix; `null` si no se pudo leer. */
  vence: number | null;
  quienCobra: PersonaDeRonda | null;
  faltan: number;
  /** `null` si no se pudo saber quién soy. */
  yoAporte: boolean | null;
  miDireccion: string | null;
  /** Mi lugar en la rueda, 1..n; `null` si no estoy en el círculo. */
  miPosicion: number | null;
  /** Mi deuda con el círculo, en unidades mínimas; `null` si no se pudo leer. */
  miDeuda: bigint | null;
  /** Con `Completado`: si ya recuperé mi garantía; `null` = no se pudo leer o no aplica. */
  miCerrado: boolean | null;
  /** Con `Completado` y sin cerrar: garantía que sigue bloqueada (unidades mínimas); `null` = no se pudo leer. */
  miGarantia: bigint | null;
  integrantes: IntegranteEnRed[];
  /** Solo con `historial: true`: mi pago de cada ronda (base cero) hasta la actual. */
  misPagos: Record<number, TipoPago | null | 'no_leido'>;
}

export function calcularNeto(bote: bigint): bigint {
  return bote - (bote * COMISION_COBRO_BPS) / 10_000n;
}

/** Dirección -> lugar (1..n) a partir de las posiciones del contrato. */
export function posicionDe(posiciones: Record<number, string>, direccion: string | null): number | null {
  if (!direccion) return null;
  for (const [k, v] of Object.entries(posiciones)) if (v === direccion) return Number(k) + 1;
  return null;
}

export function useCirculoEnRed(detalle: DetalleDeCirculo | null, opciones: { historial?: boolean } = {}) {
  const { estado: billetera } = useBilletera();
  const direccionBilletera = billetera.fase === 'lista' ? billetera.direccion : null;
  const idEnRed = detalle?.circuloEnRed ?? null;
  const llavePersonas = detalle ? detalle.participantes.map((p) => `${p.direccion}:${p.esYo}`).join(',') : '';

  const carga = useCarga<ModeloEnRed | null>(
    async () => {
      if (!detalle || idEnRed === null) return null;
      try {
        return await armar(detalle, idEnRed, direccionBilletera, Boolean(opciones.historial));
      } catch (e) {
        throw new ErrorApi(0, 'red', traducirError(e).message);
      }
    },
    [idEnRed, llavePersonas, direccionBilletera, Boolean(opciones.historial)],
    CADA_MS,
  );
  return { modelo: carga.datos, error: carga.error, cargando: carga.cargando, recargar: carga.recargar };
}

async function armar(detalle: DetalleDeCirculo, id: number, direccionBilletera: string | null, historial: boolean): Promise<ModeloEnRed> {
  const c = await leerCirculo(id);
  const nombres = new Map<string, { nombre: string; esYo: boolean }>();
  for (const p of detalle.participantes) if (p.direccion) nombres.set(p.direccion, { nombre: p.nombre, esYo: p.esYo });
  const miDireccion = direccionBilletera ?? detalle.participantes.find((p) => p.esYo && p.direccion)?.direccion ?? null;
  const persona = (direccion: string): PersonaDeRonda => {
    const n = nombres.get(direccion);
    return { direccion, nombre: n?.nombre ?? 'Otra persona', esYo: direccion === miDireccion || Boolean(n?.esYo) };
  };

  const activo = c.estado === 'Activo';
  const rondaBase = Math.min(c.ronda, Math.max(c.integrantes - 1, 0));
  const [faltanPor, vence, mio, misPagos] = await Promise.all([
    activo ? leerPendientes(id) : Promise.resolve<string[]>([]),
    activo ? leerVencimiento(id).catch(() => null) : Promise.resolve<number | null>(null),
    miDireccion && c.estado !== 'Formando' ? leerIntegrante(id, miDireccion).catch(() => null) : Promise.resolve(null),
    historial && miDireccion && c.estado !== 'Formando' ? pagosMios(id, miDireccion, activo ? c.ronda : c.integrantes - 1) : Promise.resolve({}),
  ]);

  const completado = c.estado === 'Completado';
  const direcciones = Object.values(c.posiciones);
  const cerrados: Record<string, boolean | null> = {};
  if (completado) {
    const lecturas = await Promise.all(direcciones.map((d) => estaCerrado(id, d).catch((): null => null)));
    direcciones.forEach((d, i) => (cerrados[d] = lecturas[i] ?? null));
  }
  const miCerrado = completado && miDireccion ? (cerrados[miDireccion] ?? null) : null;
  const miGarantia =
    completado && miDireccion && miCerrado === false ? await leerGarantiaBloqueada(id, miDireccion).catch((): null => null) : null;

  const cobra = activo ? c.posiciones[c.ronda] : undefined;
  const bote = c.cuota * BigInt(c.integrantes);
  const integrantes: IntegranteEnRed[] = Object.entries(c.posiciones)
    .map(([k, direccion]) => ({
      ...persona(direccion),
      posicion: Number(k) + 1,
      aporto: c.estado === 'Completado' ? true : activo ? !faltanPor.includes(direccion) : false,
      cerrado: completado ? (cerrados[direccion] ?? null) : null,
      cobraAhora: activo && direccion === cobra,
    }))
    .sort((a, b) => a.posicion - b.posicion);
  const yoEnLista = miDireccion ? integrantes.find((i) => i.direccion === miDireccion) : undefined;

  return {
    estado: c.estado,
    ronda: rondaBase + 1,
    rondaBase,
    rondas: c.integrantes,
    cuota: c.cuota,
    bote,
    neto: calcularNeto(bote),
    vence: vence !== null && vence > 0 ? vence : null,
    quienCobra: cobra ? persona(cobra) : null,
    faltan: faltanPor.length,
    yoAporte: c.estado === 'Completado' ? true : activo && yoEnLista ? yoEnLista.aporto : null,
    miDireccion,
    miPosicion: yoEnLista?.posicion ?? posicionDe(c.posiciones, miDireccion),
    miDeuda: mio ? mio.deuda : null,
    miCerrado,
    miGarantia,
    integrantes,
    misPagos,
  };
}

async function pagosMios(id: number, direccion: string, hasta: number): Promise<Record<number, TipoPago | null | 'no_leido'>> {
  const rondas = Array.from({ length: hasta + 1 }, (_, i) => i);
  const pagos = await Promise.all(rondas.map((r) => leerPago(id, r, direccion).catch((): 'no_leido' => 'no_leido')));
  return Object.fromEntries(rondas.map((r, i) => [r, pagos[i]]));
}
