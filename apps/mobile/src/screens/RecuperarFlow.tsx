import { useEffect, useState } from 'react';
import { BackHandler } from 'react-native';
import type { Llave } from '../servicios/llave';
import type { Recuperacion, ResumenDeRecuperacion } from '../servicios/recuperacion';
import type { Verificacion } from '../servicios/verificacion';
import { CodigoScreen } from './CodigoScreen';
import { GrupoConfirmaScreen } from './GrupoConfirmaScreen';
import { LlaveScreen } from './LlaveScreen';
import { RecuperadoScreen } from './RecuperadoScreen';
import { RecuperarScreen } from './RecuperarScreen';
import { SelfieScreen } from './SelfieScreen';

type Props = {
  verificacion: Verificacion;
  llave: Llave;
  recuperacion: Recuperacion;
  /** La persona dejó la recuperación y regresa a la pantalla de inicio. */
  onCancelar: () => void;
  /** La persona recuperó su acceso y entra a la app. */
  onTerminar: (resumen: ResumenDeRecuperacion) => void;
};

type Paso =
  | { nombre: 'correo' }
  | { nombre: 'codigo'; correo: string }
  | { nombre: 'selfie'; correo: string }
  | { nombre: 'grupo'; correo: string }
  | { nombre: 'llave'; correo: string }
  | { nombre: 'recuperado'; resumen: ResumenDeRecuperacion };

/**
 * "Perdí mi teléfono": las pantallas de la recuperación, una tras otra. Reutiliza
 * el código por correo y la creación de la llave de la entrada.
 *
 *   correo → código → selfie → el grupo confirma → llave nueva → recuperado
 */
export function RecuperarFlow({ verificacion, llave, recuperacion, onCancelar, onTerminar }: Props) {
  const [paso, setPaso] = useState<Paso>({ nombre: 'correo' });

  // En Android el botón de atrás deshace los dos primeros pasos. Más adelante la
  // persona ya confirmó cosas y no se puede volver atrás.
  useEffect(() => {
    if (paso.nombre !== 'correo' && paso.nombre !== 'codigo') {
      return undefined;
    }
    const suscripcion = BackHandler.addEventListener('hardwareBackPress', () => {
      if (paso.nombre === 'correo') {
        onCancelar();
      } else {
        setPaso({ nombre: 'correo' });
      }
      return true;
    });
    return () => suscripcion.remove();
  }, [paso.nombre, onCancelar]);

  switch (paso.nombre) {
    case 'correo':
      return (
        <RecuperarScreen
          onCancelar={onCancelar}
          onContinuar={async (correo) => {
            // Si el envío falla, lanza y la pantalla muestra el error sin avanzar.
            await verificacion.enviarCodigo(correo);
            setPaso({ nombre: 'codigo', correo });
          }}
        />
      );

    case 'codigo':
      return (
        <CodigoScreen
          correo={paso.correo}
          onVerificar={async (codigo) => {
            const correcto = await verificacion.verificarCodigo(paso.correo, codigo);
            if (correcto) {
              setPaso({ nombre: 'selfie', correo: paso.correo });
            }
            return correcto;
          }}
          onReenviar={() => verificacion.enviarCodigo(paso.correo)}
          onCambiarCorreo={() => setPaso({ nombre: 'correo' })}
        />
      );

    case 'selfie':
      return (
        <SelfieScreen
          onEmpezar={async () => {
            const resultado = await recuperacion.verificarSelfie();
            if (resultado.ok) {
              setPaso({ nombre: 'grupo', correo: paso.correo });
            }
            return resultado;
          }}
        />
      );

    case 'grupo':
      return (
        <GrupoConfirmaScreen
          obtener={() => recuperacion.obtenerConfirmaciones()}
          onAvisar={() => recuperacion.avisarAlGrupo()}
          onConfirmado={() => setPaso({ nombre: 'llave', correo: paso.correo })}
        />
      );

    case 'llave':
      return (
        <LlaveScreen
          onCrear={async () => {
            const resultado = await llave.crearLlave(paso.correo);
            if (resultado.ok) {
              const resumen = await recuperacion.completar();
              setPaso({ nombre: 'recuperado', resumen });
            }
            return resultado;
          }}
        />
      );

    case 'recuperado':
      return <RecuperadoScreen resumen={paso.resumen} onEntrar={() => onTerminar(paso.resumen)} />;
  }
}
