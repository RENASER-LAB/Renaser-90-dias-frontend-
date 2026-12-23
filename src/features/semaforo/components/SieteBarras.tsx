import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Presionable } from '../../../components/Presionable';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import type { DiaDelSemaforo } from '../types/semaforo.types';
import { coloresDelSemaforo } from '../utils/coloresDelSemaforo';
import { dichoDelDia } from '../utils/lecturaDelSemaforo';

const LETRAS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

export function letraDelDia(fecha: string): string {
  const d = new Date(`${fecha}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? '' : LETRAS[d.getUTCDay()];
}

/** Los siete días como barras que se tocan (spec 063 FR-014). El elegido lleva su letra en un disco: no depende solo del color. */
export function SieteBarras({ dias, elegido, onElegir }: { dias: readonly DiaDelSemaforo[]; elegido: string; onElegir: (fecha: string) => void }) {
  const { c } = useTheme();
  return (
    <View style={estilos.fila}>
      {dias.map(dia => {
        const activo = dia.fecha === elegido;
        const alto = dia.estado === 'MEDIDO' && dia.porcentaje !== null ? Math.min(100, Math.max(0, dia.porcentaje)) : 0;
        return (
          <Presionable
            key={dia.fecha}
            onPress={() => onElegir(dia.fecha)}
            accessibilityRole="button"
            accessibilityState={{ selected: activo }}
            accessibilityLabel={dichoDelDia(dia)}
            contenedorStyle={estilos.columna}
            style={estilos.boton}
          >
            <View style={[estilos.riel, { backgroundColor: c.divider }]}>
              <View testID="barra-del-dia" style={[estilos.barra, { height: `${alto}%`, backgroundColor: coloresDelSemaforo(dia.color, c).relleno }]} />
            </View>
            <View style={[estilos.disco, activo && { backgroundColor: c.textStrong }]}>
              <Text maxFontSizeMultiplier={1} style={[estilos.letra, { color: activo ? c.bg : c.textSoft }]}>
                {letraDelDia(dia.fecha)}
              </Text>
            </View>
          </Presionable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row' },
  columna: { flex: 1, minWidth: 0 },
  boton: { minHeight: 96, alignItems: 'center', gap: 5 },
  riel: { width: 19, height: 67, borderRadius: 10, overflow: 'hidden', justifyContent: 'flex-end' },
  barra: { width: '100%', borderRadius: 10 },
  disco: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  letra: { fontFamily: fuentes.redondaFuerte, fontSize: 13.5, lineHeight: 18 },
});
