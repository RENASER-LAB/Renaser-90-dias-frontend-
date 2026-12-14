import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import { BARRITAS_DEL_SEMAFORO } from '../../../theme/tokens';
import type { DiaDelSemaforo } from '../types/semaforo.types';
import { coloresDelSemaforo } from '../utils/coloresDelSemaforo';

const ALTO = 47;
/** Domingo a sábado, por `getUTCDay`. La «X» es miércoles, para no repetir la «M». */
const LETRAS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

/**
 * Los siete días del semáforo en siete barritas (2026-12-14, mockup `aprendiz.html`): el alto es el porcentaje de ese día y el color, el del
 * servidor. Un día sin porcentaje es solo el riel: nunca un 0 ni un verde (D-128). El color no va solo: la palabra y la cifra están al lado, y el
 * detalle de cada día se lee al tocar la fila. Es un dibujo para el lector de pantalla: la fila ya lo dice en su etiqueta.
 */
export function BarritasDeLaSemana({ dias }: { dias: readonly DiaDelSemaforo[] }) {
  const { c } = useTheme();
  return (
    <View style={estilos.fila} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" testID="barritas-de-la-semana">
      {dias.map(dia => (
        <View key={dia.fecha} style={estilos.dia}>
          <View style={[estilos.riel, { backgroundColor: c.divider }]}>
            {dia.porcentaje !== null ? (
              <View
                testID="barrita-medida"
                style={{ height: `${Math.min(100, Math.max(6, dia.porcentaje))}%`, borderRadius: 5, backgroundColor: dia.color === 'VERDE' || dia.color === 'AMARILLO' ? BARRITAS_DEL_SEMAFORO[dia.color] : coloresDelSemaforo(dia.color, c).relleno }}
              />
            ) : null}
          </View>
          <Text style={[estilos.letra, { color: c.textSoft }]}>{LETRAS[new Date(`${dia.fecha}T00:00:00Z`).getUTCDay()] ?? ''}</Text>
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', gap: 10 },
  dia: { alignItems: 'center', gap: 5 },
  riel: { width: 10, height: ALTO, borderRadius: 5, overflow: 'hidden', justifyContent: 'flex-end' },
  letra: { fontFamily: fuentes.regular, fontSize: 11, lineHeight: 14 },
});
