import React, { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { useTheme } from '../../../theme/ThemeContext';
import { tacto } from '../../../utils/tacto';
import { alSoltarElDeslizador } from '../utils/bienvenida';
import { letraDeHoy } from './estiloDeHoy';

const MANIJA = 60;
const BORDE = 6;
/** Desde cuántos píxeles de lado el dedo arrastra en vez de tocar. */
const ARRASTRE = 6;

/**
 * «Desliza para empezar» (spec 063 FR-004). La manija sigue al dedo 1:1, al soltar manda la distancia o la velocidad y el resorte arranca a la
 * velocidad del dedo; también se toca. Va con `PanResponder`, como `HojaDesdeAbajo`: Gesture Handler no está instalado. Con «reducir
 * movimiento» el resorte no se anima.
 */
export function DeslizarParaEmpezar({ onEmpezar }: { onEmpezar: () => void }) {
  const { c } = useTheme();
  const [ancho, setAncho] = useState(0);
  const max = Math.max(0, ancho - MANIJA - BORDE * 2);
  const x = useSharedValue(0);
  const maxRef = useRef(max);
  maxRef.current = max;
  const listo = useRef(false);
  const empezarRef = useRef(onEmpezar);
  empezarRef.current = onEmpezar;

  const empezar = () => {
    if (listo.current) return;
    listo.current = true;
    tacto.seleccion();
    empezarRef.current();
  };
  const empezarAhora = useRef(empezar);
  empezarAhora.current = empezar;

  const gesto = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > ARRASTRE && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,
        onPanResponderMove: (_, g) => x.set(Math.min(Math.max(g.dx, 0), maxRef.current)),
        onPanResponderRelease: (_, g) => {
          const soltado = Math.min(Math.max(g.dx, 0), maxRef.current);
          const decision = alSoltarElDeslizador({ x: soltado, max: maxRef.current, vx: g.vx });
          const destino = decision === 'empezar' ? maxRef.current : 0;
          x.set(withSpring(destino, { duration: 260, dampingRatio: 1, velocity: g.vx * 1000, reduceMotion: ReduceMotion.System }));
          if (decision === 'empezar') empezarAhora.current();
        },
        onPanResponderTerminate: () => x.set(withSpring(0, { duration: 260, dampingRatio: 1, reduceMotion: ReduceMotion.System })),
      }),
    [x],
  );

  const estiloManija = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

  return (
    <View {...gesto.panHandlers} onLayout={e => setAncho(e.nativeEvent.layout.width)}>
      <Pressable
        onPress={empezar}
        accessibilityRole="button"
        accessibilityLabel="Desliza para empezar"
        accessibilityHint="También puedes tocar"
        style={[estilos.riel, { backgroundColor: c.discoNeutro }]}
      >
        <Text maxFontSizeMultiplier={1.2} style={[letraDeHoy.boton, estilos.texto, { color: c.textSoft }]}>
          Desliza para empezar
        </Text>
        <Animated.View pointerEvents="none" style={[estilos.manija, { backgroundColor: c.goldGrad[0] }, estiloManija]}>
          <Icon name="play" size={TAMANO_ICONO.grande} color={c.onGold} />
        </Animated.View>
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  riel: { minHeight: MANIJA + BORDE * 2, borderRadius: 50, padding: BORDE, justifyContent: 'center' },
  texto: { textAlign: 'center', paddingLeft: MANIJA, paddingRight: 8 },
  manija: { position: 'absolute', left: BORDE, top: BORDE, width: MANIJA, height: MANIJA, borderRadius: MANIJA / 2, alignItems: 'center', justifyContent: 'center' },
});
