import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CONFIRMACIONES_NECESARIAS, HORAS_SIN_RETIRAR } from '@dominio/recuperacion';
import { esTelefonoValido, formatearTelefono, normalizarTelefono } from '@dominio/telefono';
import { Icono } from '../componentes/Icono';
import { Fondo, Simbolo } from '../componentes/Marca';
import { circuloActual, confirmadores } from '../datos/ejemplo';

function fechaLarga(fecha: Date): string {
  const dia = fecha.toLocaleDateString('es-MX', { weekday: 'long' });
  const fechaCorta = fecha.toLocaleDateString('es-MX', { day: 'numeric', month: 'long' });
  const hora = fecha.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false });
  return `${dia} ${fechaCorta} a las ${hora}`;
}

export function Recuperar() {
  const navegar = useNavigate();
  const [paso, setPaso] = useState(1);
  const [telefono, setTelefono] = useState('');
  // Quiénes ya confirmaron. En la versión real llega del contrato; aquí la
  // segunda confirmación llega sola a los pocos segundos.
  const [confirmaron, setConfirmaron] = useState(1);

  useEffect(() => {
    if (paso !== 2 || confirmaron >= CONFIRMACIONES_NECESARIAS) return;
    const t = window.setTimeout(() => setConfirmaron((n) => n + 1), 2500);
    return () => window.clearTimeout(t);
  }, [paso, confirmaron]);

  const listos = confirmaron >= CONFIRMACIONES_NECESARIAS;
  const finDeEspera = new Date(Date.now() + HORAS_SIN_RETIRAR * 60 * 60 * 1000);

  return (
    <>
      <Fondo />
      <div className="pagina-suelta">
        <Link to="/entrar" className="marca-grande" aria-label="Órbita, volver a entrar">
          <Simbolo tamano={40} />
          <span aria-hidden="true">Órbita</span>
        </Link>

        <section className="hoja-fija" aria-labelledby="paso-titulo" style={{ maxWidth: 480, padding: 28 }}>
          {paso === 1 && (
            <form
              className="paso"
              onSubmit={(e) => {
                e.preventDefault();
                if (esTelefonoValido(telefono)) setPaso(2);
              }}
            >
              <div>
                <h1 id="paso-titulo" className="paso-titulo">
                  Recuperar mi acceso
                </h1>
                <p className="paso-texto">Si perdiste tu teléfono, tu grupo puede confirmar que eres tú.</p>
              </div>
              <ol className="lista lista-blanca">
                {['Confirmas tu número con un código', 'Te tomas una selfie', 'Dos personas de tu grupo confirman'].map((t, i) => (
                  <li key={t} style={{ minHeight: 56 }}>
                    <span className="numero-paso" aria-hidden="true" style={{ flexBasis: 28, width: 28, height: 28, fontSize: 14 }}>
                      {i + 1}
                    </span>
                    <span className="lista-texto" style={{ fontSize: 16 }}>
                      {t}
                    </span>
                  </li>
                ))}
              </ol>
              <label className="campo">
                Tu número de celular
                <span className="campo-caja">
                  <span>+52</span>
                  <span className="campo-separador" aria-hidden="true" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="55 1234 5678"
                    value={formatearTelefono(telefono)}
                    onChange={(e) => setTelefono(normalizarTelefono(e.target.value))}
                  />
                </span>
              </label>
              <button type="submit" className="boton boton-primario" disabled={!esTelefonoValido(telefono)}>
                Continuar
              </button>
            </form>
          )}

          {paso === 2 && (
            <div className="paso">
              <div>
                <h1 id="paso-titulo" className="paso-titulo">
                  Tu grupo confirma
                </h1>
                <p className="paso-texto">
                  Les avisamos a {confirmadores.length} personas de {circuloActual.nombre}. Con que {CONFIRMACIONES_NECESARIAS} digan que eres tú, basta.
                </p>
              </div>
              <ul className="lista lista-blanca">
                {confirmadores.map((p, i) => (
                  <li key={p.nombre}>
                    <span className="avatar avatar-chico" aria-hidden="true">
                      {p.iniciales}
                    </span>
                    <span className="lista-principal" style={{ flex: 1 }}>
                      {p.nombre}
                    </span>
                    {i < confirmaron ? <span className="chip chip-exito">Confirmó</span> : <span className="chip chip-neutro">Esperando</span>}
                  </li>
                ))}
              </ul>
              <p role="status" style={{ fontSize: 15, fontWeight: 600, color: listos ? 'var(--al-dia-texto)' : 'var(--texto-2)' }}>
                {listos
                  ? `${confirmaron} de ${CONFIRMACIONES_NECESARIAS} confirmaciones. Ya puedes crear tu nueva llave.`
                  : `${confirmaron} de ${CONFIRMACIONES_NECESARIAS} confirmaciones. Te avisamos cuando llegue la otra.`}
              </p>
              <button type="button" className="boton boton-primario" disabled={!listos} onClick={() => setPaso(3)}>
                Crear mi nueva llave
              </button>
            </div>
          )}

          {paso === 3 && (
            <div className="paso exito" style={{ gap: 18 }}>
              <span className="circulo-exito" aria-hidden="true">
                <Icono nombre="palomita" tamano={36} grosor={2.4} />
              </span>
              <div>
                <h1 id="paso-titulo" className="paso-titulo">
                  Recuperaste tu acceso
                </h1>
                <p className="paso-texto">Tu círculo, tu turno y tu historial siguen igual.</p>
              </div>
              <div className="precaucion" style={{ alignSelf: 'stretch' }}>
                <span style={{ flex: '0 0 22px', color: 'var(--ambar-texto)' }}>
                  <Icono nombre="escudo" />
                </span>
                <p>
                  Por seguridad, los retiros esperan {HORAS_SIN_RETIRAR} horas: hasta el {fechaLarga(finDeEspera)}. Si no fuiste tú, avisa a tu grupo.
                </p>
              </div>
              <button type="button" className="boton boton-primario boton-ancho" onClick={() => navegar('/')}>
                Ir a mi círculo
              </button>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
