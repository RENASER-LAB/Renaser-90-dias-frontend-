import React, { useEffect, useState } from 'react';
import { Image, Platform, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedRef,
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { GoldButton } from '../../../components/GoldButton';
import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { useTheme } from '../../../theme/ThemeContext';
import { space } from '../../../theme/tokens';
import { fuentes } from '../../../theme/fuentes';
import { PIEZAS_DE_NAVIDAD } from '../../objetivos/arte/dibujosDePlan';
import { esNavidadEnPlan } from '../../objetivos/arte/paletaDePlan';
import { entradaParaElLanzador } from '../../renasia/components/lugarDelLanzador';
import type { AnimalParaLaTarjeta } from '../utils/animalConfigurado';

export interface FaseDelMetodo {
  numero: number;
  titulo: string;
  rango: string;
  frase: string;
  resumen: string;
  puntos: string[];
  /** El animal de la fase, con lo que configuró Administración encima del de la app. */
  animal: AnimalParaLaTarjeta;
}

/** Entre una página y la siguiente. Con el relleno de la pantalla (24) asoman 12 px de la próxima. */
const SEPARACION_PAGINAS = 12;

/** La página más cercana a `x`, dentro de `[0, total - 1]`. */
export function paginaEn(x: number, paso: number, total: number): number {
  'worklet';
  if (paso <= 0) return 0;
  return Math.max(0, Math.min(total - 1, Math.round(x / paso)));
}

/**
 * Las cuatro fases de «El Método» (spec 063 FR-015, mockup «Pasos»): arriba un mosaico por fase con su animal, y debajo la fase elegida
 * como una página (su bola con el animal, el nombre, la frase y lo que se hace), que también se desliza con el dedo.
 *
 * - Es un `ScrollView` horizontal que engancha página por página (`snapToInterval`; en la web, el `scroll-snap` del CSS). El dedo arrastra la
 *   página 1:1 y se puede dar la vuelta a mitad de camino: todo lo hace el desplazamiento del sistema.
 * - Los mosaicos son pestañas (48 o más de alto); el elegido lleva marco dorado y su estado «seleccionado», no solo color.
 * - Abajo, «Siguiente fase» para quien no desliza. Entra de los dos lados lo justo para no meterse debajo del botón flotante de SER.
 * - Abre en la fase en curso (`faseActual`); sin ella, en la primera.
 *
 * La página actual se le avisa a React solo cuando cambia (al cruzar la mitad), no en cada cuadro.
 */
export function MetodoEnPaginas({ fases, margenLateral, faseActual }: { fases: FaseDelMetodo[]; margenLateral: number; faseActual?: number | null }) {
  const { c } = useTheme();
  const lista = useAnimatedRef<Animated.ScrollView>();
  const total = fases.length;
  const inicial = Math.max(0, fases.findIndex(f => f.numero === faseActual));
  const [anchoVisible, setAnchoVisible] = useState(0);
  const [pagina, setPagina] = useState(inicial);
  const paginaActual = useSharedValue(inicial);

  const anchoPagina = Math.max(0, anchoVisible - margenLateral * 2);
  /* La separación no baja de los dos márgenes: así la fase vecina empieza fuera de la pantalla y no se asoma por el borde. */
  const separacion = Math.max(SEPARACION_PAGINAS, margenLateral * 2);
  const paso = anchoPagina + separacion;
  const ultima = pagina === total - 1;

  const alDesplazar = useAnimatedScrollHandler({
    onScroll: e => {
      const nueva = paginaEn(e.contentOffset.x, paso, total);
      if (nueva !== paginaActual.get()) {
        paginaActual.set(nueva);
        scheduleOnRN(setPagina, nueva);
      }
    },
  });

  const irA = (indice: number) => {
    const destino = Math.max(0, Math.min(total - 1, indice));
    paginaActual.set(destino);
    setPagina(destino);
    lista.current?.scrollTo({ x: destino * paso, animated: true });
  };

  return (
    <View style={{ gap: space.gap }}>
      <View style={estilos.mosaicos} accessibilityRole="tablist">
        {fases.map((fase, i) => (
          <Mosaico key={fase.numero} fase={fase} activo={i === pagina} onPress={() => irA(i)} />
        ))}
      </View>

      <View
        onLayout={(e: LayoutChangeEvent) => setAnchoVisible(e.nativeEvent.layout.width)}
        style={{ marginHorizontal: -margenLateral }}
      >
        {anchoPagina > 0 ? (
          <Animated.ScrollView
            ref={lista}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentOffset={{ x: inicial * paso, y: 0 }}
            snapToInterval={paso}
            snapToAlignment="start"
            decelerationRate="fast"
            disableIntervalMomentum
            onScroll={alDesplazar}
            scrollEventThrottle={16}
            style={Platform.OS === 'web' ? (ENGANCHE_WEB as object) : undefined}
            contentContainerStyle={{ paddingHorizontal: margenLateral, gap: separacion }}
          >
            {fases.map(fase => (
              <PaginaDeFase key={fase.numero} fase={fase} ancho={anchoPagina} actual={fase.numero === faseActual} />
            ))}
          </Animated.ScrollView>
        ) : null}
      </View>

      <View style={{ marginHorizontal: entradaParaElLanzador(margenLateral) }}>
        <GoldButton
          label={ultima ? 'Volver a la fase 1' : 'Siguiente fase'}
          icon={ultima ? undefined : 'arrow'}
          iconPosition="right"
          onPress={() => irA(ultima ? 0 : pagina + 1)}
        />
      </View>
    </View>
  );
}

function Mosaico({ fase, activo, onPress }: { fase: FaseDelMetodo; activo: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Presionable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: activo }}
      accessibilityLabel={`Fase ${fase.numero}, ${fase.titulo}`}
      contenedorStyle={estilos.columna}
      style={[estilos.mosaico, { borderColor: activo ? c.gold : c.divider, backgroundColor: activo ? c.goldWash : c.bg }]}
    >
      <AnimalDeLaFase animal={fase.animal} lado={50} />
      <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={[estilos.nombreDelMosaico, { color: activo ? c.goldInk : c.textStrong }]}>
        {`Fase ${fase.numero}`}
      </Text>
    </Presionable>
  );
}

function AnimalDeLaFase({ animal, lado }: { animal: AnimalParaLaTarjeta; lado: number }) {
  const [fallo, setFallo] = useState(false);
  useEffect(() => setFallo(false), [animal.imagen]);
  return (
    <Image
      source={fallo ? animal.imagenDeRespaldo : animal.imagen}
      onError={() => setFallo(true)}
      style={{ width: lado, height: lado }}
      resizeMode="contain"
      accessible={false}
    />
  );
}

/** En la web, la rueda del mouse y el trackpad no conocen `snapToInterval`: engancha el CSS. */
const ENGANCHE_WEB = { scrollSnapType: 'x mandatory' };
const ALINEACION_WEB = { scrollSnapAlign: 'center' };

function PaginaDeFase({ fase, ancho, actual }: { fase: FaseDelMetodo; ancho: number; actual: boolean }) {
  const { c, t } = useTheme();
  const navidad = esNavidadEnPlan();
  return (
    <View style={[estilos.pagina, { width: ancho }, Platform.OS === 'web' ? (ALINEACION_WEB as object) : null]}>
      <View style={estilos.cabecera}>
        <Text style={[estilos.rotulo, { color: c.textStrong }]}>{actual ? `Fase ${fase.numero} · Actual` : `Fase ${fase.numero}`}</Text>
        <Text style={[estilos.rotulo, { color: c.textStrong }]}>{fase.rango.replace('–', ' al ')}</Text>
      </View>

      <View style={estilos.bola} importantForAccessibility="no-hide-descendants">
        <View style={[estilos.cristal, { backgroundColor: c.goldWash, borderColor: c.ring3 }]}>
          <AnimalDeLaFase animal={fase.animal} lado={140} />
          {navidad ? (
            <>
              <Image source={PIEZAS_DE_NAVIDAD.pino} style={[estilos.pino, estilos.pinoIzquierdo]} resizeMode="contain" accessible={false} />
              <Image source={PIEZAS_DE_NAVIDAD.pino} style={[estilos.pino, estilos.pinoDerecho]} resizeMode="contain" accessible={false} />
            </>
          ) : null}
        </View>
        <View style={[estilos.base, { backgroundColor: c.goldInk }]}>
          <Icon name="star" size={TAMANO_ICONO.chico} color={c.gold} />
        </View>
      </View>

      <Text accessibilityRole="header" style={[estilos.titulo, { color: c.textStrong }]}>
        {fase.titulo}
      </Text>
      <Text style={[estilos.frase, { color: c.textSoft }]}>{`“${fase.frase}”`}</Text>

      <View style={[estilos.leccion, { borderTopColor: c.divider }]}>
        <Text style={[t.body, estilos.texto, { color: c.text }]}>{fase.resumen}</Text>
        {fase.puntos.map(punto => (
          <View key={punto} style={estilos.punto}>
            <View style={[estilos.vineta, { backgroundColor: c.gold }]} />
            <Text style={[t.body, estilos.texto, { flex: 1, color: c.textSoft }]}>{punto}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  mosaicos: { flexDirection: 'row', gap: 7 },
  columna: { flex: 1, minWidth: 0 },
  mosaico: { minHeight: 81, borderRadius: 16, borderWidth: 2, alignItems: 'center', justifyContent: 'center', paddingVertical: 4, gap: 2 },
  nombreDelMosaico: { fontFamily: fuentes.redondaFuerte, fontSize: 12.5, lineHeight: 16, letterSpacing: -0.3 },
  pagina: { gap: 10 },
  cabecera: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6, paddingHorizontal: 3 },
  rotulo: { fontFamily: fuentes.redondaFuerte, fontSize: 14, lineHeight: 18, letterSpacing: -0.4 },
  bola: { alignItems: 'center', marginTop: 4 },
  cristal: { width: 165, height: 165, borderRadius: 83, borderWidth: 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  pino: { position: 'absolute', bottom: 6, width: 46, height: 62 },
  pinoIzquierdo: { left: 8 },
  pinoDerecho: { right: 8 },
  base: { width: 112, height: 24, marginTop: -8, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  titulo: { fontFamily: fuentes.redondaFuerte, fontSize: 26, lineHeight: 30, letterSpacing: -1.2, textAlign: 'center', marginTop: 6 },
  frase: { fontFamily: fuentes.redonda, fontSize: 16.5, lineHeight: 22, letterSpacing: -0.4, textAlign: 'center', paddingHorizontal: 20 },
  leccion: { borderTopWidth: 1, paddingTop: 14, marginTop: 6, gap: 10 },
  texto: { fontFamily: fuentes.redonda, fontSize: 14.6, lineHeight: 20 },
  punto: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  vineta: { width: 6, height: 6, borderRadius: 3, marginTop: 7 },
});
