import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CodigoScreen } from './src/screens/CodigoScreen';
import { IdentidadScreen } from './src/screens/IdentidadScreen';
import { LlaveScreen } from './src/screens/LlaveScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { PrincipalScreen } from './src/screens/PrincipalScreen';
import { RecuperarFlow } from './src/screens/RecuperarFlow';
import { crearAportes } from './src/servicios/aportes';
import { crearCompartir } from './src/servicios/compartir';
import { crearCirculos } from './src/servicios/circulos';
import { crearHistoriales } from './src/servicios/historial';
import { crearIdentidad } from './src/servicios/identidad';
import { crearLlave } from './src/servicios/llave';
import { crearRecuperacion } from './src/servicios/recuperacion';
import { crearRetiros } from './src/servicios/retiros';
import { crearVerificacion } from './src/servicios/verificacion';

// Pasos de la app. Con pocas pantallas basta un estado; cuando la app tenga
// más pasos se cambia por una librería de navegación.
type Paso =
  | { nombre: 'correo' }
  | { nombre: 'codigo'; correo: string }
  | { nombre: 'llave'; correo: string }
  | { nombre: 'identidad' }
  | { nombre: 'recuperar' }
  | { nombre: 'principal' };

// Solo en desarrollo: la prueba de firma con la llave de testnet. El `require` dentro
// del `if (__DEV__)` hace que en una versión instalable no se empaquete nada de esto.
function cargarPantallaDePrueba() {
  if (__DEV__) {
    return (require('./src/dev/pruebaDeFirmaDev') as typeof import('./src/dev/pruebaDeFirmaDev')).crearPantallaDePrueba();
  }
  return undefined;
}

export default function App() {
  const verificacion = useMemo(() => crearVerificacion(), []);
  const llave = useMemo(() => crearLlave(), []);
  const identidad = useMemo(() => crearIdentidad(), []);
  const circulos = useMemo(() => crearCirculos(), []);
  const aportes = useMemo(() => crearAportes(), []);
  const retiros = useMemo(() => crearRetiros(), []);
  const historiales = useMemo(() => crearHistoriales(), []);
  const recuperacion = useMemo(() => crearRecuperacion(), []);
  const compartir = useMemo(() => crearCompartir(), []);
  const pantallaDePrueba = useMemo(() => cargarPantallaDePrueba(), []);
  const [paso, setPaso] = useState<Paso>({ nombre: 'correo' });
  // Si la persona recuperó su acceso: hasta cuándo no puede retirar dinero.
  const [retiroCongeladoHasta, setRetiroCongeladoHasta] = useState<string | undefined>();

  return (
    <SafeAreaProvider>
      {paso.nombre === 'correo' && (
        <LoginScreen
          onContinuar={async (correo) => {
            // Si el envío falla, lanza y la pantalla muestra el error sin avanzar.
            await verificacion.enviarCodigo(correo);
            setPaso({ nombre: 'codigo', correo });
          }}
          onRecuperar={() => setPaso({ nombre: 'recuperar' })}
        />
      )}

      {paso.nombre === 'codigo' && (
        <CodigoScreen
          correo={paso.correo}
          onVerificar={async (codigo) => {
            const correcto = await verificacion.verificarCodigo(paso.correo, codigo);
            if (correcto) {
              setPaso({ nombre: 'llave', correo: paso.correo });
            }
            return correcto;
          }}
          onReenviar={() => verificacion.enviarCodigo(paso.correo)}
          onCambiarCorreo={() => setPaso({ nombre: 'correo' })}
        />
      )}

      {paso.nombre === 'llave' && (
        <LlaveScreen
          onCrear={async () => {
            const resultado = await llave.crearLlave(paso.correo);
            if (resultado.ok) {
              setPaso({ nombre: 'identidad' });
            }
            return resultado;
          }}
        />
      )}

      {paso.nombre === 'identidad' && (
        <IdentidadScreen
          onTomarFoto={() => {
            // Hoy este botón da por hecha toda la verificación (versión simulada).
            // Pendiente: las pantallas de captura de la INE, la selfie y el
            // domicilio, y avisar si la verificación falla.
            identidad
              .verificar()
              .then(() => setPaso({ nombre: 'principal' }))
              .catch(() => {});
          }}
        />
      )}

      {paso.nombre === 'recuperar' && (
        <RecuperarFlow
          verificacion={verificacion}
          llave={llave}
          recuperacion={recuperacion}
          onCancelar={() => setPaso({ nombre: 'correo' })}
          onTerminar={(resumen) => {
            setRetiroCongeladoHasta(resumen.retiroCongeladoHasta);
            setPaso({ nombre: 'principal' });
          }}
        />
      )}

      {paso.nombre === 'principal' && (
        <PrincipalScreen
          circulos={circulos}
          aportes={aportes}
          retiros={retiros}
          historiales={historiales}
          recuperacion={recuperacion}
          compartir={compartir}
          retiroCongeladoHasta={retiroCongeladoHasta}
          pantallaDePrueba={pantallaDePrueba}
        />
      )}

      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
