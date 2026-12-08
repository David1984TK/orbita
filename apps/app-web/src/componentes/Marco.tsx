// El marco de las vistas con sesión: barra lateral de vidrio en pantallas
// anchas y barra de pestañas de vidrio abajo en el teléfono.

import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { circuloActual, misCirculos } from '../datos/ejemplo';
import { Icono, type NombreIcono } from './Icono';
import { Fondo, Simbolo } from './Marca';

const secciones: { a: string; texto: string; corto: string; icono: NombreIcono }[] = [
  { a: '/', texto: 'Mi círculo', corto: 'Mi círculo', icono: 'circulo' },
  { a: '/grupo', texto: 'El grupo', corto: 'El grupo', icono: 'grupo' },
  { a: '/turno', texto: 'Tu turno', corto: 'Tu turno', icono: 'turno' },
  { a: '/historial', texto: 'Mi historial', corto: 'Historial', icono: 'historial' },
];

const claseActiva = ({ isActive }: { isActive: boolean }) => (isActive ? 'activo' : undefined);

function Lateral() {
  return (
    <aside className="lateral vidrio" aria-label="Navegación">
      <Link to="/" className="lateral-marca">
        <Simbolo />
        Órbita
      </Link>
      <nav className="nav" aria-label="Principal">
        {secciones.map((s) => (
          <NavLink key={s.a} to={s.a} end className={claseActiva}>
            <Icono nombre={s.icono} />
            {s.texto}
          </NavLink>
        ))}
      </nav>
      <div className="lateral-separador" />
      <Link to="/circulos" className="lateral-seccion">
        Mis círculos<span>Ver todos</span>
      </Link>
      <nav className="nav" aria-label="Mis círculos">
        {misCirculos.enCurso.map((c) => (
          <Link key={c.id} to={c.id === circuloActual.id ? '/' : '/circulos'} style={c.id === circuloActual.id ? { fontWeight: 600 } : undefined}>
            <span className="punto" aria-hidden="true" />
            {c.nombre}
          </Link>
        ))}
        {misCirculos.formando.map((c) => (
          <NavLink key={c.id} to={`/circulos/${c.id}`} className={claseActiva}>
            <span className="punto punto-vacio" aria-hidden="true" />
            {c.nombre}
          </NavLink>
        ))}
        <NavLink to="/circulos/nuevo" className={({ isActive }) => (isActive ? 'activo' : 'nav-accion')}>
          <Icono nombre="mas" />
          Nuevo círculo
        </NavLink>
      </nav>
      <div className="lateral-relleno" />
      <nav className="nav" aria-label="Cuenta">
        <NavLink to="/perfil" className={claseActiva}>
          <Icono nombre="persona" />
          Perfil
        </NavLink>
      </nav>
    </aside>
  );
}

function Pestanas() {
  return (
    <nav className="pestanas vidrio" aria-label="Principal">
      {secciones.map((s) => (
        <NavLink key={s.a} to={s.a} end className={claseActiva}>
          <Icono nombre={s.icono} tamano={24} />
          {s.corto}
        </NavLink>
      ))}
    </nav>
  );
}

export function Marco({ children }: { children: ReactNode }) {
  return (
    <>
      <a href="#contenido" className="saltar">
        Saltar al contenido
      </a>
      <Fondo />
      <div className="marco">
        <Lateral />
        <main className="contenido" id="contenido" tabIndex={-1}>
          {children}
        </main>
        <Pestanas />
      </div>
    </>
  );
}

type CabeceraProps = {
  sobretitulo?: string;
  titulo: ReactNode;
  /** A dónde lleva el botón de volver, si la vista lo tiene. */
  volverA?: { a: string; etiqueta: string };
  acciones?: ReactNode;
};

export function Cabecera({ sobretitulo, titulo, volverA, acciones }: CabeceraProps) {
  return (
    <header className="cabecera">
      <div className="cabecera-titulos">
        {volverA && (
          <Link to={volverA.a} aria-label={volverA.etiqueta} className="boton boton-redondo vidrio">
            <Icono nombre="atras" tamano={20} grosor={2.2} />
          </Link>
        )}
        <div style={{ minWidth: 0 }}>
          {sobretitulo && <p className="sobretitulo">{sobretitulo}</p>}
          <h1 className="titulo">{titulo}</h1>
        </div>
      </div>
      {acciones}
    </header>
  );
}
