import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import type { DiaDelSemaforo } from '../types/semaforo.types';
import { coloresDelSemaforo } from '../utils/coloresDelSemaforo';
import { fechaDeBarra } from '../utils/lecturaDelSemaforo';

const RADIO = 20;
const VUELTA = 2 * Math.PI * RADIO;

/** Un día en la tira de Yo: el número dentro de un aro tan cerrado como lo cumplido. Un día sin medir queda con el aro vacío. */
export function AroDelDia({ dia }: { dia: DiaDelSemaforo }) {
  const { c } = useTheme();
  const { dia: nombre, numero } = fechaDeBarra(dia.fecha);
  const cumplido = dia.estado === 'MEDIDO' && dia.porcentaje !== null ? Math.min(100, Math.max(0, dia.porcentaje)) : 0;
  return (
    <View style={estilos.columna}>
      <View style={estilos.aro}>
        <Svg width="100%" height="100%" viewBox="0 0 46 46">
          <Circle cx={23} cy={23} r={RADIO} stroke={c.divider} strokeWidth={4} fill="none" />
          {cumplido > 0 ? (
            <Circle
              testID="avance-del-aro"
              cx={23}
              cy={23}
              r={RADIO}
              stroke={coloresDelSemaforo(dia.color, c).relleno}
              strokeWidth={4}
              strokeLinecap="round"
              strokeDasharray={`${(VUELTA * cumplido) / 100} ${VUELTA}`}
              transform="rotate(-90 23 23)"
              fill="none"
            />
          ) : null}
        </Svg>
        <View style={estilos.centro}>
          <Text maxFontSizeMultiplier={1} style={[estilos.numero, { color: c.textStrong }]}>
            {numero}
          </Text>
        </View>
      </View>
      <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={[estilos.nombre, { color: c.textSoft }]}>
        {nombre}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  columna: { flex: 1, minWidth: 0, alignItems: 'center', gap: 7 },
  aro: { width: '100%', maxWidth: 46, aspectRatio: 1 },
  centro: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  numero: { fontFamily: fuentes.negrita, fontSize: 14, lineHeight: 18, fontVariant: ['tabular-nums'] },
  nombre: { fontFamily: fuentes.regular, fontSize: 11.5, lineHeight: 15 },
});
