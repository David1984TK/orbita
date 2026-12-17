import { useEffect, type ReactNode } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { BilleteraProvider } from './billetera';
import { Marco } from './componentes/Marco';
import { Cerrado } from './pantallas/Cerrado';
import { Circulos } from './pantallas/Circulos';
import { Entrar } from './pantallas/Entrar';
import { Formando } from './pantallas/Formando';
import { Grupo } from './pantallas/Grupo';
import { Historial } from './pantallas/Historial';
import { Invitacion } from './pantallas/Invitacion';
import { MiCirculo } from './pantallas/MiCirculo';
import { NuevoCirculo } from './pantallas/NuevoCirculo';
import { Perfil } from './pantallas/Perfil';
import { Recuperar } from './pantallas/Recuperar';
import { Turno } from './pantallas/Turno';
import { REGISTRO_ABIERTO } from './registro';
import { RutaPrivada, SesionProvider } from './sesion';

const TITULOS: Record<string, string> = {
  '/': 'Mi círculo',
  '/turno': 'Tu turno',
  '/grupo': 'El grupo',
  '/historial': 'Mi historial',
  '/circulos': 'Mis círculos',
  '/circulos/nuevo': 'Nuevo círculo',
  '/perfil': 'Perfil',
  '/entrar': 'Entrar',
  '/recuperar': 'Recuperar mi acceso',
};

/** Título de la pestaña y scroll arriba al cambiar de vista. */
function AlCambiarDeVista() {
  const { pathname } = useLocation();
  useEffect(() => {
    const titulo =
      TITULOS[pathname] ??
      (pathname.startsWith('/c/')
        ? 'Te invitaron a un círculo'
        : pathname.startsWith('/circulos/')
          ? 'Formando tu círculo'
          : 'No encontramos esta página');
    document.title = `${titulo} · Órbita`;
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function NoExiste() {
  return (
    <Marco>
      <h1 className="titulo">No encontramos esta página</h1>
      <p className="nota" style={{ fontSize: 16 }}>
        Puede que el enlace esté incompleto. <Link to="/">Volver a mi círculo</Link>
      </p>
    </Marco>
  );
}

const privada = (pantalla: ReactNode) => <RutaPrivada>{pantalla}</RutaPrivada>;

export function App() {
  // Con el registro cerrado no se muestra nada de la app ni se llama a la API.
  if (!REGISTRO_ABIERTO) return <Cerrado />;
  return (
    <SesionProvider>
      <BilleteraProvider>
      <AlCambiarDeVista />
      <Routes>
        <Route path="/" element={privada(<MiCirculo />)} />
        <Route path="/aportar" element={<Navigate to="/" replace />} />
        <Route path="/turno" element={privada(<Turno />)} />
        <Route path="/grupo" element={privada(<Grupo />)} />
        <Route path="/historial" element={privada(<Historial />)} />
        <Route path="/circulos" element={privada(<Circulos />)} />
        <Route path="/circulos/nuevo" element={privada(<NuevoCirculo />)} />
        <Route path="/circulos/:id" element={privada(<Formando />)} />
        <Route path="/perfil" element={privada(<Perfil />)} />
        <Route path="/c/:id" element={<Invitacion />} />
        <Route path="/entrar" element={<Entrar />} />
        <Route path="/recuperar" element={<Recuperar />} />
        <Route path="*" element={<NoExiste />} />
      </Routes>
      </BilleteraProvider>
    </SesionProvider>
  );
}
