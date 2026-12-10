import { desgloseDeRetiro } from '@dominio/retiro';
import { SinCirculoCompleto, useCirculoEnCurso } from '../componentes/CirculoEnCurso';
import { Vacio } from '../componentes/Estados';
import { Cabecera, Marco } from '../componentes/Marco';
import { pesos } from '../dinero';

export function Turno() {
  const r = useCirculoEnCurso();
  if (r.fase !== 'listo') return <SinCirculoCompleto r={r} />;
  const c = r.circulo;
  const retiro = desgloseDeRetiro(c.cuotaSemanal * c.integrantes, 'pesos');

  return (
    <Marco>
      <Cabecera sobretitulo={c.nombre} titulo="Tu turno" />
      <Vacio titulo="Todavía no tienes turno asignado">
        <p>
          Los turnos los asigna el contrato del círculo según el historial de cada persona, no una persona ni Órbita. Se asignan cuando el círculo empieza a aportar, y aquí verás cuál es el tuyo.
        </p>
        <p style={{ marginTop: 10 }}>
          Cuando te toque recibirías {pesos(retiro.recibes)}: el bote de {pesos(retiro.bote)} menos la comisión de cobro.
        </p>
      </Vacio>
    </Marco>
  );
}
