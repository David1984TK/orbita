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
import { esCorreoValido, LARGO_MAXIMO_CORREO, normalizarCorreo } from '../domain';
import { colors } from '../theme';

type Props = {
  /** Con el correo ya limpio, para mandar el código ahí. */
  onContinuar: (correo: string) => void | Promise<void>;
  /** Regresa a la pantalla de inicio. */
  onCancelar: () => void;
};

const PASOS = [
  { titulo: 'Confirmar tu correo', detalle: 'Un minuto' },
  { titulo: 'Una selfie', detalle: 'La comparamos con tu registro' },
  { titulo: 'Tu grupo confirma', detalle: 'Unas horas, normalmente' },
];

/**
 * Primera pantalla de la recuperación: "Perdí mi teléfono". Dice qué va a pasar
 * y cuánto tarda antes de pedir nada.
 */
export function RecuperarScreen({ onContinuar, onCancelar }: Props) {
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
        <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
          <Pressable
            onPress={onCancelar}
            accessibilityRole="button"
            accessibilityLabel="Volver"
            hitSlop={12}
            style={estilos.volver}
          >
            <Text style={estilos.volverTexto}>‹ Volver</Text>
          </Pressable>

          <View style={estilos.encabezado}>
            <Text style={estilos.titulo} accessibilityRole="header">
              Recuperar mi acceso
            </Text>
            <Text style={estilos.subtitulo}>
              Tu llave vivía en el teléfono anterior. Vamos a crear una nueva.
            </Text>
          </View>

          <View style={estilos.tarjeta}>
            {PASOS.map((paso, i) => (
              <View key={paso.titulo} style={[estilos.fila, i > 0 && estilos.filaConLinea]}>
                <View
                  style={[estilos.numero, i === 0 && estilos.numeroActivo]}
                  importantForAccessibility="no-hide-descendants"
                  accessibilityElementsHidden
                >
                  <Text style={[estilos.numeroTexto, i === 0 && estilos.numeroTextoActivo]}>
                    {i + 1}
                  </Text>
                </View>
                <View style={estilos.textos}>
                  <Text style={[estilos.filaTitulo, i > 0 && estilos.filaTituloPendiente]}>
                    {paso.titulo}
                  </Text>
                  <Text style={estilos.filaDetalle}>{paso.detalle}</Text>
                </View>
              </View>
            ))}
          </View>

          <View style={estilos.campo}>
            <TextInput
              style={estilos.numeroCampo}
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

          <View style={estilos.aviso}>
            <Text style={estilos.avisoTexto}>Escribe el mismo correo con el que entraste antes.</Text>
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
  },
  contenido: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    gap: 20,
  },
  volver: {
    alignSelf: 'flex-start',
  },
  volverTexto: {
    fontSize: 17,
    fontWeight: '500',
    color: colors.cobalto,
  },
  encabezado: {
    gap: 6,
  },
  titulo: {
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: -0.8,
    color: colors.tinta,
  },
  subtitulo: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.textoSecundario,
  },
  tarjeta: {
    borderRadius: 12,
    backgroundColor: colors.tarjeta,
    paddingHorizontal: 16,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  filaConLinea: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.separador,
  },
  numero: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.fondo,
  },
  numeroActivo: {
    backgroundColor: colors.cobalto,
  },
  numeroTexto: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textoSecundario,
  },
  numeroTextoActivo: {
    color: '#FFFFFF',
  },
  textos: {
    flex: 1,
    gap: 2,
  },
  filaTitulo: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.tinta,
  },
  filaTituloPendiente: {
    fontWeight: '400',
  },
  filaDetalle: {
    fontSize: 14,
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
  numeroCampo: {
    flex: 1,
    fontSize: 17,
    color: colors.tinta,
    paddingVertical: 14,
  },
  error: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.atrasado,
  },
  aviso: {
    borderRadius: 12,
    backgroundColor: colors.tarjeta,
    padding: 16,
  },
  avisoTexto: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textoSecundario,
  },
  pie: {
    paddingHorizontal: 20,
    paddingBottom: 12,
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
});
