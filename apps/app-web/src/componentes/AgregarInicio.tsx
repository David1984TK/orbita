// Cómo agregar Órbita a la pantalla de inicio. Se usa en la entrada y en el
// aviso de "Mi círculo".

import { esIPhone } from '../plataforma';
import { Icono } from './Icono';
import { Simbolo } from './Marca';

export function PasosParaAgregar() {
  const iphone = esIPhone();
  return (
    <>
      <ol className="lista lista-blanca">
        <li>
          <span className="cuadro-icono" aria-hidden="true">
            <Icono nombre={iphone ? 'compartir' : 'adelante'} tamano={20} />
          </span>
          <span className="lista-texto">{iphone ? 'Toca Compartir abajo en Safari' : 'Abre el menú de tres puntos de Chrome'}</span>
        </li>
        <li>
          <span className="cuadro-icono" aria-hidden="true">
            <Icono nombre="agregarInicio" tamano={20} />
          </span>
          <span className="lista-texto">{iphone ? 'Elige “Agregar a inicio”' : 'Elige “Instalar app” o “Agregar a la pantalla principal”'}</span>
        </li>
        <li>
          <Simbolo tamano={40} />
          <span className="lista-texto">Abre Órbita desde ese ícono</span>
        </li>
      </ol>
    </>
  );
}
