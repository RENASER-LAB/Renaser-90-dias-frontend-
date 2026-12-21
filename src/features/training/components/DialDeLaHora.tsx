import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

import { useTheme } from '../../../theme/ThemeContext';
import { posicionEnElDial } from '../utils/filaDeLaDimension';

const RAYAS = 60;
const CAJA = 200;
const CENTRO = CAJA / 2;

/**
 * El dial del Horario (rediseño de Entrenar, 2026-12-21, mockup `entrenar-nuevo-habito.html`): 60 rayas como un reloj de 12 horas
 * alrededor de la ilustración del hábito, con un punto dorado en la hora elegida. Es un dibujo: la hora la dicen los dígitos grandes de
 * abajo, así que el lector de pantalla lo salta. Mismo trazo que `MedidorDelDia`.
 */
export function DialDeLaHora({ hora, minuto, lado = 200, children }: { hora: number; minuto: number; lado?: number; children?: React.ReactNode }) {
  const { c } = useTheme();
  const { grados, rayasEncendidas } = posicionEnElDial(hora, minuto);
  const punto = (grados - 90) * (Math.PI / 180);
  return (
    <View
      testID="dial-de-la-hora"
      style={{ width: lado, height: lado, alignItems: 'center', justifyContent: 'center' }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={lado} height={lado} viewBox={`0 0 ${CAJA} ${CAJA}`} style={{ position: 'absolute' }}>
        {Array.from({ length: RAYAS }, (_, i) => (
          <Line
            key={i}
            x1={CENTRO}
            y1={4}
            x2={CENTRO}
            y2={i % 5 === 0 ? 20 : 13}
            transform={`rotate(${i * 6} ${CENTRO} ${CENTRO})`}
            stroke={i < rayasEncendidas ? c.goldInk : c.borderStrong}
            strokeOpacity={i < rayasEncendidas ? 1 : 0.7}
            strokeWidth={i % 5 === 0 ? 2.4 : 1.4}
            strokeLinecap="round"
          />
        ))}
        <Circle cx={CENTRO + 86 * Math.cos(punto)} cy={CENTRO + 86 * Math.sin(punto)} r={6} fill={c.gold} />
      </Svg>
      {children}
    </View>
  );
}
