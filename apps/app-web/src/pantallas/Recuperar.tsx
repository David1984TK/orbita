import { Link } from 'react-router-dom';
import { Fondo, Simbolo } from '../componentes/Marca';

/**
 * La recuperación con ayuda del grupo necesita la llave y los contratos, que
 * todavía no existen. Mientras tanto se dice la verdad: tu número es tu acceso.
 */
export function Recuperar() {
  return (
    <>
      <Fondo />
      <div className="pagina-suelta">
        <Link to="/entrar" className="marca-grande" aria-label="Órbita, volver a entrar">
          <Simbolo tamano={40} />
          <span aria-hidden="true">Órbita</span>
        </Link>

        <section className="hoja-fija" aria-labelledby="paso-titulo" style={{ maxWidth: 480, padding: 28 }}>
          <div className="paso">
            <div>
              <h1 id="paso-titulo" className="paso-titulo">
                Cambié o perdí mi teléfono
              </h1>
              <p className="paso-texto">Tu número de celular es tu acceso a Órbita: con él recibes el código por WhatsApp.</p>
            </div>
            <ul className="lista lista-blanca">
              <li style={{ minHeight: 56 }}>
                <span className="lista-texto" style={{ fontSize: 16 }}>
                  <strong>Si conservas el mismo número</strong> en un teléfono nuevo, entra normal: te mandamos un código y listo.
                </span>
              </li>
              <li style={{ minHeight: 56 }}>
                <span className="lista-texto" style={{ fontSize: 16 }}>
                  <strong>Si cambiaste de número</strong>, todavía no podemos pasar tu cuenta a otro. Estamos construyendo la recuperación con confirmación de tu grupo.
                </span>
              </li>
            </ul>
            <Link to="/entrar" className="boton boton-primario">
              Entrar con mi número
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
