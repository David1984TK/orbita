import { Fondo, Simbolo } from '../componentes/Marca';

/** Lo que se ve en tuorbita.com.mx/app mientras el registro no esté abierto. */
export function Cerrado() {
  return (
    <>
      <Fondo />
      <div className="pagina-suelta">
        <a href="/" className="marca-grande" aria-label="Órbita, ir al inicio">
          <Simbolo tamano={40} />
          <span aria-hidden="true">Órbita</span>
        </a>
        <section className="hoja-fija" aria-labelledby="paso-titulo">
          <div className="paso">
            <div>
              <h1 id="paso-titulo" className="paso-titulo">
                Estamos abriendo el acceso
              </h1>
              <p className="paso-texto">
                Todavía no puedes crear tu cuenta. Cuando Órbita abra, entrarás con tu correo y un código que te mandamos, y verás tus propios círculos.
              </p>
            </div>
            <a href="/" className="boton boton-primario">
              Volver al inicio
            </a>
            <p className="nota-chica">Por ahora no pedimos ningún dato.</p>
          </div>
        </section>
      </div>
    </>
  );
}
