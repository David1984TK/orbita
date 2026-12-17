// La billetera de pruebas de la persona: una llave en este navegador (solo testnet),
// registrada en su cuenta de Órbita. La llave secreta nunca sale del navegador.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, ErrorApi, type RespuestaDeGrifo } from './api';
import { useSesion } from './sesion';
import { saldoDePesos } from './stellar/circulo';
import type { Firmante } from './stellar/firmante';
import { llaveDeDesarrollo } from './stellar/llaveDeDesarrollo';
import { esTestnet } from './stellar/red';

export type EstadoDeBilletera =
  | { fase: 'no_disponible' }
  | { fase: 'preparando'; paso: string }
  | { fase: 'lista'; direccion: string }
  | { fase: 'error'; mensaje: string };

type Valor = {
  estado: EstadoDeBilletera;
  firmante: Firmante | null;
  saldo: bigint | null;
  recargarSaldo(): Promise<void>;
  pedirPesos(): Promise<RespuestaDeGrifo>;
  reintentar(): void;
};

const Contexto = createContext<Valor | null>(null);

const OTRA_LLAVE =
  'Esta cuenta ya usa otra llave de pruebas, guardada en el navegador donde la creó. Ábrela desde ese navegador.';

const LIMITE_MS = 30_000;
function conTiempo<T>(p: Promise<T>, que: string): Promise<T> {
  return Promise.race([
    p,
    new Promise<never>((_, no) => setTimeout(() => no(new Error(`Se agotó el tiempo al ${que}. Intenta de nuevo.`)), LIMITE_MS)),
  ]);
}

// Una sola preparación en vuelo por dirección (StrictMode monta dos veces).
// Si falla se olvida, para que Reintentar vuelva a intentarlo.
const enVuelo = new Map<string, Promise<void>>();
function prepararUnaVez(direccion: string, tarea: () => Promise<void>): Promise<void> {
  let p = enVuelo.get(direccion);
  if (!p) {
    p = tarea().finally(() => enVuelo.delete(direccion));
    enVuelo.set(direccion, p);
  }
  return p;
}

export function BilleteraProvider({ children }: { children: ReactNode }) {
  const { estado: sesion, actualizarCuenta } = useSesion();
  const cuenta = sesion.fase === 'dentro' ? sesion.cuenta : null;
  const activa = cuenta !== null && !!cuenta.nombre;
  const idDeCuenta = cuenta?.id ?? null;

  const [estado, setEstado] = useState<EstadoDeBilletera>({ fase: 'no_disponible' });
  const [firmante, setFirmante] = useState<Firmante | null>(null);
  const [saldo, setSaldo] = useState<bigint | null>(null);
  const [intento, setIntento] = useState(0);
  // Siempre la última función, sin que cambiarla reinicie la preparación.
  const actualizar = useRef(actualizarCuenta);
  actualizar.current = actualizarCuenta;
  const direccionRegistrada = useRef<string | null>(null);
  direccionRegistrada.current = cuenta?.direccion ?? null;

  useEffect(() => {
    setFirmante(null);
    setSaldo(null);
    if (!activa) {
      setEstado({ fase: 'no_disponible' });
      return;
    }
    if (!esTestnet) {
      setEstado({ fase: 'no_disponible' });
      return;
    }
    // `vigente` cubre el doble montaje de StrictMode y la salida de la sesión.
    let vigente = true;
    const paso = (texto: string) => vigente && setEstado({ fase: 'preparando', paso: texto });
    (async () => {
      try {
        const llave = llaveDeDesarrollo();
        const direccion = llave.direccion();
        await prepararUnaVez(direccion, async () => {
          paso('Creando tu cuenta de pruebas');
          await llave.prepararCuenta();
          const registrada = direccionRegistrada.current;
          if (registrada === direccion) return;
          if (registrada !== null) throw new ErrorApi(0, 'otra_llave', OTRA_LLAVE);
          paso('Registrando tu cuenta');
          try {
            const { reto } = await api.retoDeDireccion();
            const firma = await llave.firmarMensaje(reto);
            const nueva = await api.guardarDireccion(direccion, firma);
            actualizar.current(nueva);
          } catch (e) {
            if (!(e instanceof ErrorApi) || (e.codigo !== 'direccion_en_uso' && e.codigo !== 'direccion_bloqueada')) throw e;
            // Puede ser que otra preparación ya la registró con esta misma llave.
            const actual = await api.yo().catch(() => null);
            if (actual?.direccion !== direccion) throw e;
            actualizar.current(actual);
          }
        });
        if (!vigente) return;
        paso('Leyendo tu saldo');
        const s = await conTiempo(saldoDePesos(direccion), 'leer tu saldo').catch(() => null);
        if (!vigente) return;
        setFirmante(llave);
        setSaldo(s);
        setEstado({ fase: 'lista', direccion });
      } catch (e) {
        if (!vigente) return;
        const mensaje =
          e instanceof ErrorApi
            ? e.codigo === 'direccion_en_uso' || e.codigo === 'direccion_bloqueada'
              ? OTRA_LLAVE
              : e.mensaje
            : e instanceof Error && /tiempo/.test(e.message)
              ? e.message
              : 'No pudimos preparar tu cuenta de pruebas. Intenta de nuevo.';
        setEstado({ fase: 'error', mensaje });
      }
    })();
    return () => {
      vigente = false;
    };
  }, [activa, idDeCuenta, intento]);

  const direccion = estado.fase === 'lista' ? estado.direccion : null;

  const recargarSaldo = useCallback(async () => {
    if (!direccion) return;
    try {
      setSaldo(await saldoDePesos(direccion));
    } catch {
      // Se conserva el último saldo conocido.
    }
  }, [direccion]);

  const pedirPesos = useCallback(async () => {
    const r = await api.pedirPesosDePrueba();
    await recargarSaldo();
    return r;
  }, [recargarSaldo]);

  const reintentar = useCallback(() => setIntento((n) => n + 1), []);

  const valor = useMemo<Valor>(
    () => ({ estado, firmante, saldo, recargarSaldo, pedirPesos, reintentar }),
    [estado, firmante, saldo, recargarSaldo, pedirPesos, reintentar],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useBilletera(): Valor {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useBilletera se usa dentro de <BilleteraProvider>.');
  return valor;
}
