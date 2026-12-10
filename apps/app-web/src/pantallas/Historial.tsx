import { Vacio } from '../componentes/Estados';
import { Cabecera, Marco } from '../componentes/Marco';

export function Historial() {
  return (
    <Marco>
      <Cabecera sobretitulo="Lo que has hecho en Órbita" titulo="Mi historial" />
      <Vacio titulo="Todavía no tienes historial">
        <p>
          Tu historial y tu nivel se construyen con tus aportes a tiempo en círculos completos. Como aún no hay aportes, no hay nada que mostrar, y no inventamos un puntaje.
        </p>
      </Vacio>
    </Marco>
  );
}
