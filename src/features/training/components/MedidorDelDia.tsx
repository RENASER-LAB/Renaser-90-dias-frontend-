import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Line } from 'react-native-svg';

import { fuentes } from '../../../theme/fuentes';
import { CURVA_SALIDA } from '../../../theme/movimiento';
import { useTheme } from '../../../theme/ThemeContext';

/** 60 rayas, como los minutos de un reloj; una de cada cinco, más larga. */
const RAYAS = 60;
const CAJA = 128;
const CENTRO = CAJA / 2;

/**
 * El medidor de Entrenar (2026-12-14, mockup `aprendiz.html`): cuánto del día va cumplido, como un reloj de 60 rayas con un punto dorado al
 * final de lo avanzado y «4/12» en el centro. Es un dibujo: la cifra ya la dice el resumen de al lado, así que el lector de pantalla no la repite.
 *
 * No se anima al abrir la pestaña (se ve cada vez). Solo al cumplir uno más, la cifra salta una vez (28/12: saltaba de 3 a 4 sin avisar).
 */
export function MedidorDelDia({ hechos, total }: { hechos: number; total: number }) {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const lado = Math.round(Math.min(135, Math.max(96, width * 0.328)));
  const avance = total > 0 ? Math.min(1, hechos / total) : 0;
  const punto = (avance * 360 - 90) * (Math.PI / 180);
  const reducido = useReducedMotion();
  const salto = useSharedValue(1);
  const anteriores = useRef(hechos);
  useEffect(() => {
    const subio = hechos > anteriores.current;
    anteriores.current = hechos;
    if (!subio || reducido) return;
    salto.set(withSequence(withTiming(1.18, { duration: 90, easing: CURVA_SALIDA }), withSpring(1, { damping: 12, stiffness: 240 })));
  }, [hechos, reducido, salto]);
  const estiloDelSalto = useAnimatedStyle(() => ({ transform: [{ scale: salto.get() }] }));
  return (
    <View
      testID="medidor-del-dia"
      style={{ width: lado, height: lado }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={lado} height={lado} viewBox={`0 0 ${CAJA} ${CAJA}`}>
        {Array.from({ length: RAYAS }, (_, i) => (
          <Line
            key={i}
            x1={CENTRO}
            y1={4}
            x2={CENTRO}
            y2={i % 5 === 0 ? 18 : 12}
            transform={`rotate(${i * 6} ${CENTRO} ${CENTRO})`}
            stroke={i < avance * RAYAS ? c.goldInk : c.border}
            strokeWidth={i % 5 === 0 ? 2.5 : 1.5}
            strokeLinecap="round"
          />
        ))}
        <Circle cx={CENTRO + 55 * Math.cos(punto)} cy={CENTRO + 55 * Math.sin(punto)} r={5.5} fill={c.gold} />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, estilos.centro, estiloDelSalto]}>
        <Text style={[estilos.hechos, { color: c.textStrong }]}>{hechos}</Text>
        <Text style={[estilos.total, { color: c.textSoft }]}>/{total}</Text>
      </Animated.View>
    </View>
  );
}

const estilos = StyleSheet.create({
  centro: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', paddingTop: '34%' },
  hechos: { fontFamily: fuentes.media, fontSize: 32.5, letterSpacing: -1.7, fontVariant: ['tabular-nums'] },
  total: { fontFamily: fuentes.regular, fontSize: 14.8, marginLeft: 1, fontVariant: ['tabular-nums'] },
});
