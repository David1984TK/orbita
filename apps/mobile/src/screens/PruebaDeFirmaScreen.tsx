import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { descripcionDelDispositivo, lineaDeBitacora } from '../servicios/bitacora';
import type { Firmante } from '../servicios/firmante';
import type { LlaveDeDesarrollo, PasoDePreparacion } from '../servicios/llaveDeDesarrollo';
import type { ResultadoDePrueba } from '../servicios/pruebaDeFirma';
import { colors } from '../theme';

type Props = {
  /** Crea o recupera la llave de desarrollo. */
  obtenerLlave: () => Promise<LlaveDeDesarrollo>;
  /** Firma una llamada de prueba a un contrato. */
  firmar: (firmante: Firmante) => Promise<ResultadoDePrueba>;
  onVolver: () => void;
};

type Estado =
  | { tipo: 'preparando'; paso: PasoDePreparacion | 'llave' }
  | { tipo: 'lista' }
  | { tipo: 'firmando' }
  | { tipo: 'firmada'; resultado: ResultadoDePrueba; bitacora: string }
  | { tipo: 'error'; mensaje: string; dondeFallo: 'preparar' | 'firmar'; bitacora?: string };

const TEXTO_PASO: Record<PasoDePreparacion | 'llave', string> = {
  llave: 'Creando tu llave de prueba…',
  consultando: 'Revisando tu cuenta de pruebas…',
  'creando-cuenta': 'Creando tu cuenta de pruebas…',
  'creando-linea': 'Activando los pesos de prueba…',
  lista: 'Cuenta lista.',
};

const MENSAJE_PREPARAR = 'No pudimos preparar tu cuenta de pruebas. Revisa tu conexión e inténtalo de nuevo.';

export const direccionAcortada = (d: string) => (d.length > 12 ? `${d.slice(0, 6)}…${d.slice(-6)}` : d);

/** Solo en desarrollo: comprueba que el teléfono puede firmar una llamada a un contrato de la red de pruebas. */
export function PruebaDeFirmaScreen({ obtenerLlave, firmar, onVolver }: Props) {
  const [estado, setEstado] = useState<Estado>({ tipo: 'preparando', paso: 'llave' });
  const [direccion, setDireccion] = useState<string | null>(null);
  const llave = useRef<LlaveDeDesarrollo | null>(null);
  const promesaLlave = useRef<Promise<LlaveDeDesarrollo> | null>(null);
  const preparando = useRef(false);
  const firmando = useRef(false);
  const vivo = useRef(true);
  // Las funciones del padre pueden cambiar en cada render: se leen siempre de aquí
  // para que un re-render no vuelva a preparar la cuenta ni pise el estado.
  const obtenerLlaveRef = useRef(obtenerLlave);
  const firmarRef = useRef(firmar);
  obtenerLlaveRef.current = obtenerLlave;
  firmarRef.current = firmar;

  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
    };
  }, []);

  const preparar = useCallback(async () => {
    if (preparando.current) return;
    preparando.current = true;
    setEstado({ tipo: 'preparando', paso: 'llave' });
    try {
      promesaLlave.current ??= obtenerLlaveRef.current();
      llave.current ??= await promesaLlave.current;
      if (!vivo.current) return;
      setDireccion(llave.current.direccion());
      await llave.current.prepararCuenta((paso) => {
        if (vivo.current) setEstado({ tipo: 'preparando', paso });
      });
      if (vivo.current) setEstado({ tipo: 'lista' });
    } catch (e) {
      if (llave.current === null) promesaLlave.current = null;
      if (vivo.current) {
        const detalle = e instanceof Error && /tiempo/i.test(e.message) ? e.message : MENSAJE_PREPARAR;
        setEstado({ tipo: 'error', mensaje: detalle, dondeFallo: 'preparar' });
      }
    } finally {
      preparando.current = false;
    }
  }, []);

  // Solo al montar: un re-render del padre no debe volver a preparar la cuenta.
  useEffect(() => {
    void preparar();
  }, [preparar]);

  async function firmarPrueba() {
    if (llave.current === null || firmando.current) return;
    firmando.current = true;
    setEstado({ tipo: 'firmando' });
    const dispositivo = descripcionDelDispositivo();
    try {
      const resultado = await firmarRef.current(llave.current);
      if (!vivo.current) return;
      const bitacora = lineaDeBitacora({ fecha: new Date(), dispositivo, resultado: 'ok', hash: resultado.hash });
      setEstado({ tipo: 'firmada', resultado, bitacora });
    } catch (e) {
      if (!vivo.current) return;
      const mensaje = e instanceof Error ? e.message : 'Algo salió mal al firmar. Inténtalo de nuevo en un momento.';
      const bitacora = lineaDeBitacora({ fecha: new Date(), dispositivo, resultado: 'error' });
      setEstado({ tipo: 'error', mensaje, dondeFallo: 'firmar', bitacora });
    } finally {
      firmando.current = false;
    }
  }

  const bitacora = estado.tipo === 'firmada' || estado.tipo === 'error' ? estado.bitacora : undefined;

  return (
    <SafeAreaView edges={['top']} style={estilos.pantalla}>
      <ScrollView contentContainerStyle={estilos.contenido}>
        <Pressable onPress={onVolver} accessibilityRole="button" accessibilityLabel="Volver" style={estilos.volver}>
          <Text style={estilos.volverTexto}>‹ Volver</Text>
        </Pressable>
        <Text style={estilos.titulo} accessibilityRole="header">
          Prueba de firma
        </Text>
        <Text style={estilos.nota}>Solo para desarrollo, en la red de pruebas. No mueve dinero.</Text>

        <View style={estilos.tarjeta}>
          <View style={estilos.fila}>
            <Text style={estilos.filaTitulo}>Tu cuenta de pruebas</Text>
            <Text style={estilos.filaValor} accessibilityLabel="Dirección de tu cuenta de pruebas">
              {direccion === null ? '…' : direccionAcortada(direccion)}
            </Text>
          </View>
        </View>

        {estado.tipo === 'preparando' && (
          <View style={estilos.estado}>
            <ActivityIndicator color={colors.cobalto} />
            <Text style={estilos.mensaje}>{TEXTO_PASO[estado.paso]}</Text>
          </View>
        )}

        {estado.tipo === 'lista' && <Text style={estilos.mensaje}>Cuenta lista. Ya puedes firmar.</Text>}

        {estado.tipo === 'firmando' && (
          <View style={estilos.estado}>
            <ActivityIndicator color={colors.cobalto} />
            <Text style={estilos.mensaje}>Firmando y esperando la confirmación…</Text>
          </View>
        )}

        {estado.tipo === 'firmada' && (
          <View style={estilos.tarjeta}>
            <View style={estilos.fila}>
              <Text style={estilos.filaTitulo}>Firma confirmada</Text>
              <Text style={[estilos.filaValor, estilos.verde]}>{(estado.resultado.duracionMs / 1000).toFixed(1)} s</Text>
            </View>
            <View style={[estilos.fila, estilos.filaConLinea]}>
              <Text style={estilos.filaTitulo}>Registro</Text>
              <Text style={estilos.filaValor}>{estado.resultado.ledger}</Text>
            </View>
            <View style={[estilos.fila, estilos.filaConLinea]}>
              <Text style={estilos.filaTitulo}>Huella</Text>
              <Text style={estilos.filaValor} selectable accessibilityLabel="Huella de la firma">
                {direccionAcortada(estado.resultado.hash)}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                Linking.openURL(`https://stellar.expert/explorer/testnet/tx/${estado.resultado.hash}`).catch(() => {});
              }}
              accessibilityRole="button"
              accessibilityLabel="Ver en Stellar Expert"
              style={[estilos.fila, estilos.filaConLinea]}
            >
              <Text style={estilos.enlace}>Ver en Stellar Expert</Text>
              <Text style={estilos.flecha}>›</Text>
            </Pressable>
          </View>
        )}

        {estado.tipo === 'error' && (
          <Text style={estilos.error} accessibilityRole="alert">
            {estado.mensaje}
          </Text>
        )}

        {bitacora !== undefined && (
          <View style={estilos.tarjeta}>
            <View style={estilos.bloque}>
              <Text style={estilos.filaTitulo}>Línea de bitácora</Text>
              <Text style={estilos.bitacora} selectable>
                {bitacora}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                Share.share({ message: bitacora }).catch(() => {});
              }}
              accessibilityRole="button"
              accessibilityLabel="Copiar o compartir"
              style={[estilos.fila, estilos.filaConLinea]}
            >
              <Text style={estilos.enlace}>Copiar o compartir</Text>
              <Text style={estilos.flecha}>›</Text>
            </Pressable>
          </View>
        )}

        {(estado.tipo === 'lista' || estado.tipo === 'firmada' || (estado.tipo === 'error' && estado.dondeFallo === 'firmar')) && (
          <Pressable
            onPress={() => void firmarPrueba()}
            accessibilityRole="button"
            style={({ pressed }) => [estilos.boton, pressed && estilos.botonPresionado]}
          >
            <Text style={estilos.botonTexto}>Firmar una prueba</Text>
          </Pressable>
        )}

        {estado.tipo === 'error' && estado.dondeFallo === 'firmar' && (
          <Pressable onPress={() => void preparar()} accessibilityRole="button" style={estilos.reintentar}>
            <Text style={estilos.enlace}>Preparar de nuevo</Text>
          </Pressable>
        )}

        {estado.tipo === 'error' && estado.dondeFallo === 'preparar' && (
          <Pressable onPress={() => void preparar()} accessibilityRole="button" style={estilos.reintentar}>
            <Text style={estilos.enlace}>Reintentar</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colors.fondo },
  contenido: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 32, gap: 20 },
  volver: { alignSelf: 'flex-start', paddingVertical: 8 },
  volverTexto: { fontSize: 17, fontWeight: '500', color: colors.cobalto },
  titulo: { fontSize: 32, fontWeight: '700', letterSpacing: -0.8, color: colors.tinta },
  nota: { fontSize: 14, lineHeight: 21, color: colors.textoSecundario },
  tarjeta: { borderRadius: 12, backgroundColor: colors.tarjeta, overflow: 'hidden' },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  filaConLinea: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.separador },
  filaTitulo: { fontSize: 17, color: colors.tinta },
  filaValor: { fontSize: 17, color: colors.textoSecundario },
  verde: { color: colors.alDia },
  bloque: { paddingHorizontal: 16, paddingVertical: 14, gap: 6 },
  bitacora: { fontSize: 13, lineHeight: 19, color: colors.textoSecundario },
  enlace: { fontSize: 17, fontWeight: '500', color: colors.cobalto },
  flecha: { fontSize: 22, color: colors.textoInactivo },
  estado: { alignItems: 'center', gap: 12, paddingVertical: 8 },
  mensaje: { fontSize: 15, lineHeight: 22, textAlign: 'center', color: colors.textoSecundario },
  error: { fontSize: 15, lineHeight: 22, color: colors.atrasado, backgroundColor: colors.atrasadoSuave, borderRadius: 12, padding: 16 },
  boton: { borderRadius: 14, backgroundColor: colors.cobalto, paddingVertical: 16, alignItems: 'center' },
  botonPresionado: { opacity: 0.85 },
  botonTexto: { fontSize: 17, fontWeight: '600', color: '#FFFFFF' },
  reintentar: { alignSelf: 'center', padding: 8 },
});
