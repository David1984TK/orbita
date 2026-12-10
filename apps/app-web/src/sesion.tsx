// La sesión de la persona y sus círculos, disponibles en toda la app.
//
// Al abrir la app se pregunta al servidor quién es (GET /api/yo): la cookie es
// HttpOnly, así que el navegador no puede leerla y no hay forma de "adivinar"
// la sesión desde aquí.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { alPerderSesion, api, type Cuenta, type ResumenDeCirculo } from './api';
import { Cargando } from './componentes/Estados';

type Estado = { fase: 'cargando' } | { fase: 'fuera' } | { fase: 'dentro'; cuenta: Cuenta };

type Valor = {
  estado: Estado;
  /** Se llama al terminar de verificar el código. */
  iniciar(cuenta: Cuenta): void;
  actualizarCuenta(cuenta: Cuenta): void;
  salir(): Promise<void>;
  /** Mis círculos; `null` mientras se cargan. */
  circulos: ResumenDeCirculo[] | null;
  recargarCirculos(): Promise<void>;
};

const Contexto = createContext<Valor | null>(null);

export function SesionProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>({ fase: 'cargando' });
  const [circulos, setCirculos] = useState<ResumenDeCirculo[] | null>(null);

  useEffect(() => {
    let vigente = true;
    api
      .yo()
      .then((cuenta) => vigente && setEstado({ fase: 'dentro', cuenta }))
      // Sin sesión es lo normal. Si el servidor no contesta tampoco hay sesión que
      // mostrar: se pide entrar, y ahí aparecerá el error de verdad si persiste.
      .catch(() => vigente && setEstado({ fase: 'fuera' }));
    alPerderSesion(() => {
      setEstado({ fase: 'fuera' });
      setCirculos(null);
    });
    return () => {
      vigente = false;
      alPerderSesion(null);
    };
  }, []);

  const recargarCirculos = useCallback(async () => {
    try {
      setCirculos(await api.misCirculos());
    } catch {
      // Si falla, la pantalla que lo pidió muestra su propio error; la lista
      // lateral simplemente se queda como estaba.
    }
  }, []);

  const dentro = estado.fase === 'dentro';
  useEffect(() => {
    if (dentro) void recargarCirculos();
    else setCirculos(null);
  }, [dentro, recargarCirculos]);

  const valor = useMemo<Valor>(
    () => ({
      estado,
      iniciar: (cuenta) => setEstado({ fase: 'dentro', cuenta }),
      actualizarCuenta: (cuenta) => setEstado({ fase: 'dentro', cuenta }),
      salir: async () => {
        try {
          await api.salir();
        } finally {
          setEstado({ fase: 'fuera' });
          setCirculos(null);
        }
      },
      circulos,
      recargarCirculos,
    }),
    [estado, circulos, recargarCirculos],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSesion(): Valor {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useSesion se usa dentro de <SesionProvider>.');
  return valor;
}

/** La cuenta de quien está dentro. Solo se usa en pantallas que están detrás de <RutaPrivada>. */
export function useCuenta(): Cuenta {
  const { estado } = useSesion();
  if (estado.fase !== 'dentro') throw new Error('useCuenta se usa solo con sesión.');
  return estado.cuenta;
}

/** Solo rutas dentro de la app: nunca una dirección completa ni "//otro-sitio". */
export function rutaSegura(ruta: string | null | undefined): string | null {
  if (!ruta || !/^\/(?!\/)[\w\-./?=&%]*$/.test(ruta)) return null;
  return ruta;
}

/** Deja pasar solo a quien tiene sesión y nombre; a los demás los manda a entrar y los trae de vuelta. */
export function RutaPrivada({ children }: { children: ReactNode }) {
  const { estado } = useSesion();
  const ubicacion = useLocation();
  if (estado.fase === 'cargando') return <Cargando pantalla />;
  const aqui = encodeURIComponent(ubicacion.pathname + ubicacion.search);
  if (estado.fase === 'fuera' || !estado.cuenta.nombre) return <Navigate to={`/entrar?siguiente=${aqui}`} replace />;
  return <>{children}</>;
}
