import { fuentes } from '../../../theme/fuentes';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GoldButton } from '../../../components/GoldButton';
import { Icon, TAMANO_ICONO, type IconName } from '../../../components/Icon';
import { navegacionRef } from '../../../navigation/navegacionRef';
import { useResponsive } from '../../../theme/responsive';
import { useTheme } from '../../../theme/ThemeContext';
import { CURVA_SALIDA } from '../../../theme/movimiento';
import { tacto } from '../../../utils/tacto';
import type { MomentoGrande } from '../estado/momentoGrande';
import {
  AMORTIGUACION_DE_ENTRADA,
  ESCALA_DE_ENTRADA,
  PANTALLA_MS,
  llevaConfeti,
  planDeLaPantalla,
  textosDeLaPantalla,
  type TextosDeLaPantalla,
} from '../utils/pantallaDeCelebracion';
import { Aureo } from './Aureo';
import { BrasasDoradas } from './BrasasDoradas';
import { Confeti } from './Confeti';
import { ContadorQueSube } from './ContadorQueSube';

const TAMANO_AUREO = 277;
const TAMANO_AUREO_CON_ANIMAL = 176;
const TAMANO_ANIMAL = 150;

const ICONO_DEL_CONTADOR: Record<TextosDeLaPantalla['contadores'][number]['clave'], IconName> = {
  habitos: 'checkCheck',
  acciones: 'target',
  puntos: 'star',
  racha: 'flame',
};

/** En Hoy el botón dice a dónde vuelve; sobre otra pestaña la pantalla solo se cierra («Seguir»). */
function textoDelBoton(): string {
  return navegacionRef.isReady() && (navegacionRef.getCurrentRoute() as { name?: string } | undefined)?.name === 'Hoy' ? 'Volver a Hoy' : 'Seguir';
}

/**
 * La pantalla completa de los momentos grandes (pedido del dueño, 2026-10-07): todos los hábitos del día, rachas de 7
 * y 30 y fase nueva. Con la piel del mockup `hoy-fenix.html` (spec 063 FR-011, 2026-12-23): Áureo grande celebrando, el
 * mensaje, las cifras de hoy en sus casillas, brasas doradas sutiles y el botón. Se cierra sola, tocando en cualquier
 * lado, con el botón o con «atrás». Sin sonido; una vibración de logro al aparecer. Cuándo sale no cambió.
 *
 * Movimiento (emil-design-eng, animate-expo): velo con fundido de 220 ms; el contenido entra desde escala 0.96 y
 * opacidad 0 con un resorte; sale en 180 ms. Todo `transform`/`opacity` en el hilo de la interfaz; los números los
 * escribe un worklet. Con «reducir movimiento»: Áureo quieto, solo fundidos, sin brasas.
 *
 * Es lo único que se mueve mientras está: Áureo de Hoy pasa a su foto fija.
 */
export function PantallaDeCelebracion({ momento, onCerrar }: { momento: MomentoGrande; onCerrar: () => void }) {
  const { c, t } = useTheme();
  const insets = useSafeAreaInsets();
  const { rs, isShort } = useResponsive();
  const reducido = useReducedMotion();
  const [plan] = useState(() => planDeLaPantalla(reducido));
  const [boton] = useState(textoDelBoton);
  const textos = textosDeLaPantalla(momento);
  const cerrar = useCierre(onCerrar, plan.entrada === 'fundido');
  const conAnimal = momento.principal === 'fase' && momento.fase !== null;
  const ladoDeAureo = Math.round(rs(conAnimal ? TAMANO_AUREO_CON_ANIMAL : TAMANO_AUREO) * (isShort ? 0.75 : 1));

  useAparicion(textos.anuncio, cerrar.cerrar);

  return (
    <Animated.View style={[estilos.capa, cerrar.estiloVelo]} testID="pantalla-de-celebracion" accessibilityViewIsModal>
      <View style={[estilos.capa, { backgroundColor: c.bg }]} />
      <Animated.View style={[estilos.capa, cerrar.estiloContenido]}>
        <ScrollView
          contentContainerStyle={[estilos.contenido, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            style={estilos.cuerpo}
            onPress={cerrar.cerrar}
            accessibilityRole="button"
            accessibilityLabel={`${textos.anuncio}. Tocar para cerrar`}
          >
            <View pointerEvents="none" style={estilos.escena}>
              <View style={[estilos.halo, { backgroundColor: c.goldWash }]} />
              {plan.brasas && !llevaConfeti(momento, plan) ? <BrasasDoradas color={c.gold} /> : null}
              <View style={estilos.fila}>
                {conAnimal ? (
                  <Image
                    source={momento.fase!.animal.imagen}
                    placeholder={momento.fase!.animal.imagenDeRespaldo}
                    contentFit="contain"
                    style={{ width: TAMANO_ANIMAL, height: TAMANO_ANIMAL, marginRight: -18 }}
                    accessibilityIgnoresInvertColors
                    testID="animal-de-la-fase"
                  />
                ) : null}
                <Aureo gesto="celebra" size={ladoDeAureo} quieto={plan.fenix === 'quieto'} testID="aureo-celebrando" />
              </View>
            </View>

            <View pointerEvents="none" style={estilos.textos}>
              {textos.numeroGrande !== null ? (
                <ContadorQueSube
                  valor={textos.numeroGrande}
                  sube={plan.contadoresSuben}
                  esperaMs={PANTALLA_MS.esperaContadores}
                  duracionMs={PANTALLA_MS.contadores}
                  style={[estilos.numeroGrande, { color: c.goldInk }]}
                  testID="numero-grande"
                />
              ) : null}
              <Text style={[estilos.titulo, { color: c.textStrong }]}>{textos.titulo}</Text>
              {textos.bajada ? <Text style={[estilos.bajada, { color: c.textSoft }]}>{textos.bajada}</Text> : null}
              {textos.lineas.map(linea => (
                <Text key={linea} style={[t.body, estilos.centrado, { color: c.goldInk, fontFamily: fuentes.media }]}>
                  {linea}
                </Text>
              ))}
              {textos.contadores.length > 0 ? (
                <View style={estilos.contadores}>
                  {textos.contadores.map(cuenta => (
                    <View key={cuenta.clave} style={[estilos.contador, { borderColor: c.goldInk, backgroundColor: c.goldWash }]}>
                      <View style={[estilos.cara, { backgroundColor: c.bg }]}>
                        <Icon name={ICONO_DEL_CONTADOR[cuenta.clave]} size={TAMANO_ICONO.normal} color={c.goldInk} />
                        <ContadorQueSube
                          valor={cuenta.valor}
                          prefijo={cuenta.clave === 'puntos' ? '+' : ''}
                          sube={plan.contadoresSuben}
                          esperaMs={PANTALLA_MS.esperaContadores}
                          duracionMs={PANTALLA_MS.contadores}
                          style={[estilos.cifra, { color: c.goldInk }]}
                          testID={`contador-${cuenta.clave}`}
                        />
                        {cuenta.de !== undefined ? <Text style={[estilos.cifra, { color: c.goldInk }]}>{`de ${cuenta.de}`}</Text> : null}
                      </View>
                      <Text style={[estilos.rotulo, { color: c.textStrong }]}>{cuenta.rotulo}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          </Pressable>

          <GoldButton label={boton} icon="arrow" onPress={cerrar.cerrar} style={estilos.boton} />
        </ScrollView>
      </Animated.View>
      {llevaConfeti(momento, plan) ? <Confeti /> : null}
    </Animated.View>
  );
}

/**
 * Entrada y salida. La entrada arranca al montar; `cerrar` corre la salida (180 ms) y recién después avisa. Tocar dos
 * veces no cierra dos veces.
 */
function useCierre(onCerrar: () => void, soloFundido: boolean) {
  const velo = useSharedValue(0);
  const entrada = useSharedValue(soloFundido ? 1 : ESCALA_DE_ENTRADA);
  const opacidad = useSharedValue(0);
  const cerrando = useRef(false);
  const avisar = useRef(onCerrar);
  avisar.current = onCerrar;

  useEffect(() => {
    velo.set(withTiming(1, { duration: PANTALLA_MS.velo, easing: CURVA_SALIDA }));
    opacidad.set(withTiming(1, { duration: soloFundido ? PANTALLA_MS.velo : PANTALLA_MS.velo + 60, easing: CURVA_SALIDA }));
    if (!soloFundido) entrada.set(withSpring(1, { duration: PANTALLA_MS.entrada, dampingRatio: AMORTIGUACION_DE_ENTRADA }));
  }, [velo, entrada, opacidad, soloFundido]);

  const cerrar = useCallback(() => {
    if (cerrando.current) return;
    cerrando.current = true;
    const salida = { duration: PANTALLA_MS.salida, easing: CURVA_SALIDA };
    velo.set(withTiming(0, salida));
    if (!soloFundido) entrada.set(withTiming(0.98, salida));
    setTimeout(() => avisar.current(), PANTALLA_MS.salida);
  }, [velo, entrada, soloFundido]);

  const estiloVelo = useAnimatedStyle(() => ({ opacity: velo.get() }));
  const estiloContenido = useAnimatedStyle(() => ({ opacity: opacidad.get(), transform: [{ scale: entrada.get() }] }));
  return { cerrar, estiloVelo, estiloContenido };
}

/** Al aparecer: una vibración de logro, el anuncio para el lector de pantalla, «atrás» cierra y el cierre solo. */
function useAparicion(anuncio: string, cerrar: () => void) {
  useEffect(() => {
    tacto.hito();
    AccessibilityInfo.announceForAccessibility?.(anuncio);
    const atras = BackHandler.addEventListener('hardwareBackPress', () => {
      cerrar();
      return true;
    });
    let espera: ReturnType<typeof setTimeout> | null = null;
    let vivo = true;
    /* Con lector de pantalla no se cierra sola: hay que poder escucharla entera. */
    Promise.resolve(AccessibilityInfo.isScreenReaderEnabled?.())
      .catch(() => false)
      .then(lector => {
        if (vivo && !lector) espera = setTimeout(cerrar, PANTALLA_MS.autocierre);
      });
    return () => {
      vivo = false;
      atras.remove();
      if (espera) clearTimeout(espera);
    };
    // Solo al aparecer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

const estilos = StyleSheet.create({
  capa: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  contenido: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 24, gap: 16, width: '100%', maxWidth: 560, alignSelf: 'center' },
  cuerpo: { flexGrow: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', gap: 16 },
  escena: { alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: 260, height: 260, borderRadius: 130 },
  fila: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' },
  textos: { alignSelf: 'stretch', alignItems: 'stretch', gap: 10 },
  numeroGrande: { fontFamily: fuentes.redondaFuerte, fontSize: 88, lineHeight: 96, letterSpacing: -2, textAlign: 'center' },
  titulo: { fontFamily: fuentes.redondaFuerte, fontSize: 29, lineHeight: 33, letterSpacing: -1.3, textAlign: 'center' },
  bajada: { fontFamily: fuentes.redonda, fontSize: 16, lineHeight: 21, letterSpacing: -0.4, textAlign: 'center' },
  centrado: { textAlign: 'center' },
  contadores: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 16 },
  contador: { flexBasis: '45%', flexGrow: 1, borderRadius: 18, borderWidth: 3, overflow: 'hidden', alignItems: 'stretch' },
  cara: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 7, minHeight: 52, borderRadius: 15, paddingHorizontal: 6 },
  cifra: { fontFamily: fuentes.redondaFuerte, fontSize: 18, lineHeight: 23, letterSpacing: -0.6, textAlign: 'center', fontVariant: ['tabular-nums'] },
  rotulo: { fontFamily: fuentes.redondaFuerte, fontSize: 13, lineHeight: 17, textAlign: 'center', paddingVertical: 6 },
  boton: { alignSelf: 'stretch' },
});
