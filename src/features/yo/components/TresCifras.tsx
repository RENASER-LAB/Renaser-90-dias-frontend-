import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';

export interface CifraDeYo {
  rotulo: string;
  cifra: string;
  /** «Récord: 9 días», solo bajo la racha y solo si el servidor lo manda. */
  nota?: string | null;
}

/** La fila de cifras de Yo (spec 063 FR-012): columnas centradas entre dos líneas. Sin ninguna, no se dibuja nada. */
export function TresCifras({ cifras }: { cifras: readonly CifraDeYo[] }) {
  const { c } = useTheme();
  if (cifras.length === 0) return null;
  return (
    <View style={[estilos.fila, { borderColor: c.divider }]}>
      {cifras.map((x, i) => (
        <View key={x.rotulo} accessible style={[estilos.columna, i > 0 && { borderLeftWidth: 1, borderLeftColor: c.divider }]}>
          <Text style={[estilos.cifra, { color: c.textStrong }]} numberOfLines={1} adjustsFontSizeToFit>
            {x.cifra}
          </Text>
          <Text style={[estilos.rotulo, { color: c.textSoft }]}>{x.rotulo}</Text>
          {x.nota ? <Text style={[estilos.rotulo, estilos.nota, { color: c.textSoft }]}>{x.nota}</Text> : null}
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'stretch', borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: 12 },
  columna: { flex: 1, minWidth: 0, alignItems: 'center', paddingHorizontal: 4, gap: 3 },
  cifra: { fontFamily: fuentes.negrita, fontSize: 19, lineHeight: 23, letterSpacing: -0.7, fontVariant: ['tabular-nums'] },
  rotulo: { fontFamily: fuentes.regular, fontSize: 12.5, lineHeight: 16, textAlign: 'center' },
  nota: { fontSize: 13, fontVariant: ['tabular-nums'] },
});
