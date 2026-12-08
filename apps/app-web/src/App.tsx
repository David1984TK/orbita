import { useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { Marco } from './componentes/Marco';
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

const TITULOS: Record<string, string> = {
  '/': 'Mi círculo',
  '/aportar': 'Aportar',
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
    if (pathname !== '/aportar') window.scrollTo(0, 0);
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

export function App() {
  return (
    <>
      <AlCambiarDeVista />
      <Routes>
        <Route path="/" element={<MiCirculo />} />
        <Route path="/aportar" element={<MiCirculo aportando />} />
        <Route path="/turno" element={<Turno />} />
        <Route path="/grupo" element={<Grupo />} />
        <Route path="/historial" element={<Historial />} />
        <Route path="/circulos" element={<Circulos />} />
        <Route path="/circulos/nuevo" element={<NuevoCirculo />} />
        <Route path="/circulos/:id" element={<Formando />} />
        <Route path="/perfil" element={<Perfil />} />
        <Route path="/c/:id" element={<Invitacion />} />
        <Route path="/entrar" element={<Entrar />} />
        <Route path="/recuperar" element={<Recuperar />} />
        <Route path="*" element={<NoExiste />} />
      </Routes>
    </>
  );
}
