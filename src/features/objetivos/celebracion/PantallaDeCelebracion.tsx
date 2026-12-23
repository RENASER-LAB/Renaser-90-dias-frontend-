/**
 * La celebración de Plan a pantalla completa (spec 058 FR-028 a FR-031, mockup `plan-celebracion-animada.html`): la escena en video y,
 * encima, el texto, las cifras y los botones con datos reales. Con «reducir movimiento», sin el módulo nativo o si el video falla, se ve
 * el último cuadro con el texto: nunca una pantalla vacía.
 */
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GoldButton } from '../../../components/GoldButton';
import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { useResponsive } from '../../../theme/responsive';
import { CURVA_SALIDA } from '../../../theme/movimiento';
import { useTheme } from '../../../theme/ThemeContext';
import { tacto } from '../../../utils/tacto';
import { enTemporada } from '../../alarmas/temporadas';
import { letra } from '../components/hojas/estiloDeHoja';
import { EscenaEnVideo, hayVideoNativo } from './components/EscenaEnVideo';
import { BAJADA_DE_LA_MUSICA_MS } from './components/MusicaDeLaEscena';
import { CompartirLogro } from './components/CompartirLogro';
import { escenaDe } from './escenas';
import { guardarSilenciada, leerSilenciada } from './estado/memoria';
import { SEGUNDOS_PARA_EL_TEXTO, type ContenidoDeCelebracion } from './utils/reglas';

/** Si el video no arranca en este tiempo, se muestra el último cuadro. */
export const ESPERA_DEL_VIDEO_MS = 3000;
const PROPORCION = { ancho: 540, alto: 1168 };
/** Desde aquí abajo el video queda liso y va el texto. */
const DONDE_EMPIEZA_EL_TEXTO = 0.58;
const ESCALON_MS = 80;
const ENTRADA_MS = 260;

export interface AccionesDeLaCelebracion {
  compartir?: boolean;
  alVerMiRecorrido?: () => void;
  alAnotarMiAvance?: () => void;
}

export function PantallaDeCelebracion({
  contenido,
  alCerrar,
  acciones = {},
}: {
  contenido: ContenidoDeCelebracion;
  alCerrar: () => void;
  acciones?: AccionesDeLaCelebracion;
}) {
  const { c, mode } = useTheme();
  const { width, height } = useWindowDimensions();
  const { horizontalPadding } = useResponsive();
  const insets = useSafeAreaInsets();
  const reducido = useReducedMotion();
  const [escena] = useState(() => escenaDe(contenido.escena, enTemporada('navidad', new Date()), mode === 'dark'));
  const [conVideo] = useState(() => !reducido && hayVideoNativo());
  const [fallo, setFallo] = useState(false);
  const [saltado, setSaltado] = useState(false);
  const [conTexto, setConTexto] = useState(!conVideo);
  const [saliendo, setSaliendo] = useState(false);
  const [silenciada, setSilenciada] = useState<boolean | null>(null);
  const arranco = useRef(false);
  const cierre = useRef<ReturnType<typeof setTimeout> | null>(null);
  const video = conVideo && !fallo;

  useEffect(() => {
    tacto.logro();
    if (conVideo) void leerSilenciada().then(setSilenciada);
    return () => {
      if (cierre.current) clearTimeout(cierre.current);
    };
  }, [conVideo]);

  const alFallar = useCallback(() => {
    setFallo(true);
    setConTexto(true);
  }, []);

  useEffect(() => {
    if (!video) return undefined;
    const reloj = setTimeout(() => {
      if (!arranco.current) alFallar();
    }, ESPERA_DEL_VIDEO_MS);
    return () => clearTimeout(reloj);
  }, [video, alFallar]);

  const alAvanzar = useCallback(
    (segundos: number) => {
      if (segundos > 0) arranco.current = true;
      if (segundos >= SEGUNDOS_PARA_EL_TEXTO[contenido.escena]) setConTexto(true);
    },
    [contenido.escena],
  );

  const saltar = () => {
    setSaltado(true);
    setConTexto(true);
  };

  const opacidad = useSharedValue(1);
  const estiloDeSalida = useAnimatedStyle(() => ({ opacity: opacidad.get() }));
  const cerrar = (despues: () => void = alCerrar) => {
    if (cierre.current) return;
    if (!video) {
      despues();
      return;
    }
    setSaliendo(true);
    opacidad.set(withTiming(0, { duration: BAJADA_DE_LA_MUSICA_MS, easing: CURVA_SALIDA, reduceMotion: ReduceMotion.Never }));
    cierre.current = setTimeout(despues, BAJADA_DE_LA_MUSICA_MS);
  };

  const alternarMusica = () => {
    const otra = !silenciada;
    setSilenciada(otra);
    void guardarSilenciada(otra);
  };

  /* `cover` anclado arriba. */
  const escala = Math.max(width / PROPORCION.ancho, height / PROPORCION.alto);
  const marco = {
    position: 'absolute' as const,
    top: 0,
    left: (width - PROPORCION.ancho * escala) / 2,
    width: PROPORCION.ancho * escala,
    height: PROPORCION.alto * escala,
  };

  const botones: React.ReactNode[] = [];
  if (acciones.compartir) botones.push(<CompartirLogro key="compartir" contenido={contenido} escena={escena} />);
  const { alAnotarMiAvance, alVerMiRecorrido } = acciones;
  if (alAnotarMiAvance) {
    botones.push(<GoldButton key="anotar" label="Anotar mi avance" onPress={() => cerrar(alAnotarMiAvance)} textStyle={letra.boton} />);
  }
  if (alVerMiRecorrido) botones.push(<BotonDeTexto key="recorrido" texto="Ver mi recorrido" alTocar={() => cerrar(alVerMiRecorrido)} />);
  if (contenido.escena === 'semana') botones.push(<GoldButton key="volver" label="Volver a mi plan" onPress={() => cerrar()} textStyle={letra.boton} />);
  else if (!alVerMiRecorrido) botones.push(<BotonDeTexto key="volver" texto="Volver a mi plan" alTocar={() => cerrar()} />);

  return (
    <Modal visible animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => cerrar()}>
      <Animated.View style={[estilos.raiz, { backgroundColor: c.bg }, estiloDeSalida]}>
        {video && !saltado ? <Image testID="primer-cuadro" source={escena.inicio} style={marco} resizeMode="cover" accessible={false} /> : null}
        {video && silenciada !== null ? (
          <EscenaEnVideo
            fuente={escena.video}
            musica={escena.musica}
            silenciada={silenciada}
            apagando={saltado || saliendo}
            estilo={marco}
            alAvanzar={alAvanzar}
            alFallar={alFallar}
          />
        ) : null}
        {!video || saltado ? <Image testID="ultimo-cuadro" source={escena.cuadro} style={marco} resizeMode="cover" accessible={false} /> : null}
        {/* El fondo liso del texto entra con el texto: durante la escena no tapa nada. */}
        {conTexto ? (
          <Animated.View testID="fondo-del-texto" pointerEvents="none" entering={FadeIn.duration(260)} style={StyleSheet.absoluteFill}>
            <LinearGradient
              pointerEvents="none"
              colors={[`${c.bg}00`, c.bg]}
              style={[estilos.degradado, { top: height * (DONDE_EMPIEZA_EL_TEXTO - 0.1), height: height * 0.11 }]}
            />
            <View pointerEvents="none" style={[estilos.base, { top: height * (DONDE_EMPIEZA_EL_TEXTO + 0.01) - 1, backgroundColor: c.bg }]} />
          </Animated.View>
        ) : null}

        {conTexto ? (
          <ScrollView
            contentContainerStyle={[
              estilos.contenido,
              { paddingTop: height * DONDE_EMPIEZA_EL_TEXTO, paddingHorizontal: horizontalPadding + 4, paddingBottom: insets.bottom + 20 },
            ]}
            showsVerticalScrollIndicator={false}
          >
            <View style={estilos.columna}>
              <Pieza indice={0}>
                <Text style={[estilos.ceja, { color: c.goldInk }]}>{contenido.ceja}</Text>
              </Pieza>
              <Pieza indice={1}>
                <Text accessibilityRole="header" style={[estilos.titulo, { color: c.textStrong }]}>{contenido.titulo}</Text>
              </Pieza>
              {contenido.linea ? (
                <Pieza indice={2}>
                  <Text style={[estilos.linea, { color: c.textSoft }]}>{contenido.linea}</Text>
                </Pieza>
              ) : null}
              {contenido.cifras.length > 0 ? (
                <Pieza indice={3}>
                  <View style={[estilos.cifras, { borderColor: c.divider }]}>
                    {contenido.cifras.map((cifra, i) => (
                      <View
                        key={cifra.rotulo}
                        accessible
                        accessibilityLabel={`${cifra.rotulo}: ${cifra.valor}`}
                        style={[estilos.cifra, i > 0 && { borderLeftWidth: 1, borderColor: c.divider }]}
                      >
                        <Text style={[estilos.valor, { color: c.textStrong }]} numberOfLines={1} adjustsFontSizeToFit>{cifra.valor}</Text>
                        <Text style={[letra.detalle, estilos.centrado, { color: c.textSoft }]}>{cifra.rotulo}</Text>
                      </View>
                    ))}
                  </View>
                </Pieza>
              ) : null}
              {contenido.barra ? (
                <Pieza indice={3}>
                  <View accessible accessibilityRole="progressbar" accessibilityLabel={contenido.barra.extremos.join(', ')}>
                    <View style={[estilos.riel, { backgroundColor: c.divider }]}>
                      <View style={{ width: `${contenido.barra.porcentaje}%`, height: '100%', borderRadius: 4, backgroundColor: c.gold }} />
                    </View>
                    <View style={estilos.extremos}>
                      {contenido.barra.extremos.map(extremo => (
                        <Text key={extremo} style={[letra.detalle, { color: c.textSoft }]}>{extremo}</Text>
                      ))}
                    </View>
                  </View>
                </Pieza>
              ) : null}
            </View>
            <Pieza indice={4}>
              <View style={estilos.botones}>{botones}</View>
            </Pieza>
          </ScrollView>
        ) : (
          <Pressable testID="saltar-al-final" style={StyleSheet.absoluteFill} onPress={saltar} accessibilityRole="button" accessibilityLabel="Saltar al final" />
        )}

        {video && silenciada !== null ? (
          <Presionable
            onPress={alternarMusica}
            accessibilityRole="button"
            accessibilityLabel={silenciada ? 'Activar la música' : 'Silenciar la música'}
            contenedorStyle={[estilos.musica, { top: insets.top + 8 }]}
            style={[estilos.botonDeMusica, { backgroundColor: c.cardBg }]}
          >
            <Icon name={silenciada ? 'volumeOff' : 'volume'} size={TAMANO_ICONO.grande} color={c.textStrong} />
          </Presionable>
        ) : null}
      </Animated.View>
    </Modal>
  );
}

function BotonDeTexto({ texto, alTocar }: { texto: string; alTocar: () => void }) {
  const { c } = useTheme();
  return (
    <Presionable onPress={alTocar} accessibilityRole="button" accessibilityLabel={texto} style={estilos.botonDeTexto}>
      <Text style={[letra.boton, { color: c.goldInk }]}>{texto}</Text>
    </Presionable>
  );
}

/** Cada pieza del texto entra un poco después de la anterior; con «reducir movimiento», de una vez. */
function Pieza({ indice, children }: { indice: number; children: React.ReactNode }) {
  const reducido = useReducedMotion();
  const avance = useSharedValue(reducido ? 1 : 0);
  useEffect(() => {
    if (reducido) return;
    avance.set(withDelay(indice * ESCALON_MS, withTiming(1, { duration: ENTRADA_MS, easing: CURVA_SALIDA })));
  }, [avance, indice, reducido]);
  const estilo = useAnimatedStyle(() => ({ opacity: avance.get(), transform: [{ translateY: (1 - avance.get()) * 18 }] }));
  return <Animated.View style={estilo}>{children}</Animated.View>;
}

const estilos = StyleSheet.create({
  raiz: { flex: 1, overflow: 'hidden' },
  degradado: { position: 'absolute', left: 0, right: 0 },
  base: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  contenido: { flexGrow: 1, justifyContent: 'space-between', gap: 20, width: '100%', maxWidth: 560, alignSelf: 'center' },
  columna: { gap: 8 },
  ceja: { ...letra.seccion, fontSize: 14, textAlign: 'center' },
  titulo: { ...letra.grande, fontSize: 32, lineHeight: 36, letterSpacing: -1.2, textAlign: 'center' },
  linea: { ...letra.texto, fontSize: 16, lineHeight: 22, textAlign: 'center' },
  centrado: { textAlign: 'center' },
  cifras: { flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, marginTop: 6 },
  cifra: { flex: 1, paddingVertical: 12, paddingHorizontal: 2, alignItems: 'center' },
  valor: { ...letra.cifra, fontSize: 25, lineHeight: 30 },
  riel: { height: 8, borderRadius: 4, overflow: 'hidden', marginTop: 12, marginBottom: 6 },
  extremos: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6 },
  botones: { gap: 4 },
  botonDeTexto: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  musica: { position: 'absolute', right: 12 },
  botonDeMusica: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
