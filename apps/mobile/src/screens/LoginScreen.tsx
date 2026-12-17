import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Marca } from '../components/Marca';
import { esCorreoValido, LARGO_MAXIMO_CORREO, normalizarCorreo } from '../domain';
import { colors } from '../theme';

type Props = {
  /**
   * Se llama al tocar "Continuar" con el correo ya limpio: en minúsculas y sin
   * espacios. Ejemplo: "ana@ejemplo.com".
   */
  onContinuar: (correo: string) => void | Promise<void>;
  /** La persona perdió su teléfono y quiere recuperar el acceso. */
  onRecuperar: () => void;
};

/**
 * Primera pantalla de entrada: el correo.
 *
 * No hay contraseña: el correo es la identidad y el siguiente paso es el código
 * de 6 dígitos que se manda ahí. Esta pantalla solo entrega el correo limpio a
 * quien la use.
 */
export function LoginScreen({ onContinuar, onRecuperar }: Props) {
  const [correo, setCorreo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valido = esCorreoValido(correo);
  const puedeContinuar = valido && !enviando;

  // Se espera a que el código salga: si el envío falla, la persona se queda aquí
  // con el error y puede reintentar, en vez de esperar un código que no llega.
  async function continuar() {
    if (!puedeContinuar) {
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      await onContinuar(normalizarCorreo(correo));
    } catch {
      setError(MENSAJE_ERROR_ENVIO);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <SafeAreaView style={estilos.pantalla}>
      <KeyboardAvoidingView
        style={estilos.teclado}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={estilos.cuerpo}
          contentContainerStyle={estilos.centro}
          keyboardShouldPersistTaps="handled"
        >
          <View style={estilos.marca}>
            <Marca tamano={72} />
            <Text style={estilos.nombre}>Órbita</Text>
            <Text style={estilos.lema}>
              Tu ahorro en grupo, sin que nadie tenga que guardarlo.
            </Text>
          </View>

          <View style={estilos.campo}>
            <TextInput
              style={estilos.numero}
              value={correo}
              onChangeText={(texto) => {
                setCorreo(texto);
                setError(null);
              }}
              placeholder="tucorreo@ejemplo.com"
              placeholderTextColor={colors.textoTenue}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              maxLength={LARGO_MAXIMO_CORREO}
              returnKeyType="done"
              onSubmitEditing={continuar}
              accessibilityLabel="Correo electrónico"
            />
          </View>
        </ScrollView>

        <View style={estilos.pie}>
          {error !== null && (
            <Text style={estilos.error} accessibilityRole="alert">
              {error}
            </Text>
          )}
          <Pressable
            onPress={continuar}
            disabled={!puedeContinuar}
            accessibilityRole="button"
            accessibilityState={{ disabled: !puedeContinuar, busy: enviando }}
            style={({ pressed }) => [
              estilos.boton,
              !puedeContinuar && estilos.botonInactivo,
              pressed && estilos.botonPresionado,
            ]}
          >
            <Text style={estilos.botonTexto}>{enviando ? 'Enviando…' : 'Continuar'}</Text>
          </Pressable>

          {/* Texto plano a propósito. Cuando existan el Aviso de Privacidad y
              los Términos, estas dos frases se vuelven enlaces. Un enlace que
              no lleva a ningún lado es peor que no tener enlace. */}
          <Text style={estilos.legal}>
            Al continuar aceptas los Términos y el Aviso de Privacidad.
          </Text>

          <Pressable onPress={onRecuperar} accessibilityRole="button" hitSlop={8}>
            <Text style={estilos.recuperar}>Perdí mi teléfono</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const MENSAJE_ERROR_ENVIO =
  'No pudimos mandar el código. Revisa tu conexión e inténtalo de nuevo.';

const estilos = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: colors.fondo,
  },
  teclado: {
    flex: 1,
    paddingHorizontal: 20,
  },
  cuerpo: {
    flex: 1,
  },
  centro: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: 28,
  },
  marca: {
    alignItems: 'center',
    gap: 12,
  },
  nombre: {
    fontSize: 29,
    fontWeight: '700',
    letterSpacing: -1,
    color: colors.tinta,
  },
  lema: {
    maxWidth: 240,
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
    color: colors.textoSecundario,
  },
  campo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    minHeight: 52,
    borderRadius: 12,
    backgroundColor: colors.tarjeta,
  },
  numero: {
    flex: 1,
    fontSize: 17,
    color: colors.tinta,
    paddingVertical: 14,
  },
  pie: {
    paddingBottom: 8,
    gap: 10,
  },
  boton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.cobalto,
  },
  botonInactivo: {
    opacity: 0.4,
  },
  botonPresionado: {
    opacity: 0.85,
  },
  botonTexto: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  recuperar: {
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '500',
    color: colors.cobalto,
    paddingVertical: 4,
  },
  error: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    color: colors.atrasado,
  },
  legal: {
    fontSize: 12.5,
    lineHeight: 17,
    textAlign: 'center',
    color: colors.textoSecundario,
  },
});
