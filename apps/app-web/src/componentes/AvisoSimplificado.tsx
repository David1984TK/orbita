// El aviso de privacidad simplificado que se muestra ANTES de pedir el correo.
// El texto sigue la Parte B de docs/aviso-de-privacidad-borrador.md; si cambia
// allá, cambia aquí y se sube VERSION_DEL_AVISO (apps/mobile/src/domain/aviso.ts).

import { useId } from 'react';
import { DATOS_DEL_AVISO } from '../aviso';

const POR_COMPLETAR = (que: string) => `[POR COMPLETAR: ${que}]`;

type Props = { aceptado: boolean; onCambio: (aceptado: boolean) => void };

export function AvisoSimplificado({ aceptado, onCambio }: Props) {
  const id = useId();
  const d = DATOS_DEL_AVISO;
  return (
    <div className="aviso-privacidad">
      <section aria-labelledby={`${id}-t`} tabIndex={0}>
        <h2 id={`${id}-t`} className="aviso-privacidad-titulo">
          Cómo cuidamos tus datos en Órbita
        </h2>
        <p>
          <strong>Responsable:</strong> {d.razonSocial ?? POR_COMPLETAR('razón social')}, con domicilio en {d.domicilio ?? POR_COMPLETAR('domicilio')}.
        </p>
        <p>
          <strong>Qué datos guardamos:</strong> tu correo, el nombre que escribas, tus preferencias de avisos, los datos de tus sesiones y los círculos en los que participas. No pedimos datos sensibles. La cuota y tu participación en un círculo pueden considerarse información patrimonial, por eso te pedimos tu consentimiento expreso.
        </p>
        <p>
          <strong>Para qué:</strong> crear tu cuenta, mandarte tu código de acceso, hacer funcionar tus círculos (las demás personas del círculo ven tu nombre, nunca tu correo), enviarte los avisos que elijas y cuidar la seguridad del servicio. Sin esto no podemos darte el servicio. Usamos proveedores en el extranjero (Estados Unidos) para alojar el servicio y enviar correos; solo tratan tus datos por cuenta nuestra.
        </p>
        <p>
          <strong>Tú decides:</strong> puedes cambiar tus avisos, ejercer tus derechos de acceso, rectificación, cancelación y oposición, o eliminar tu cuenta cuando quieras, en {d.medioArco ?? POR_COMPLETAR('medio para derechos ARCO')}.
        </p>
        <p>
          {d.urlIntegral ? (
            <a href={d.urlIntegral} target="_blank" rel="noopener noreferrer">
              Leer el aviso de privacidad completo
            </a>
          ) : (
            POR_COMPLETAR('enlace al aviso integral')
          )}
        </p>
      </section>
      <label className="casilla">
        <input type="checkbox" checked={aceptado} onChange={(e) => onCambio(e.target.checked)} />
        <span>He leído el aviso de privacidad y acepto el tratamiento de mis datos para crear y usar mi cuenta.</span>
      </label>
    </div>
  );
}
