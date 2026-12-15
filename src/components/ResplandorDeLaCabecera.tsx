import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '../theme/ThemeContext';

/**
 * El resplandor dorado de arriba a la derecha de Entrenar (2026-12-14, mockup `aprendiz.html`). Va detrás de todo, no se toca y no se mueve:
 * es fondo, no un adorno que compita con el medidor.
 */
export function ResplandorDeLaCabecera() {
  const { c } = useTheme();
  return (
    <View pointerEvents="none" style={estilos.caja} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="resplandor" cx="96%" cy="34%" rx="90%" ry="66%">
            <Stop offset="0" stopColor={c.gold} stopOpacity={0.16} />
            <Stop offset="1" stopColor={c.gold} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#resplandor)" />
      </Svg>
    </View>
  );
}

const estilos = StyleSheet.create({ caja: { position: 'absolute', top: 0, left: 0, right: 0, height: 360 } });
