import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Presionable } from '../../../components/Presionable';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';

/** «Hoy · Semana · Mes» de la hoja «Tu 80/20», subrayadas (mockup del 2026-12-22). La elegida se distingue por la raya, no solo por el color. */
export function PestanasDelOchentaVeinte<T extends string>({
  opciones,
  valor,
  onCambiar,
}: {
  opciones: readonly { valor: T; etiqueta: string }[];
  valor: T;
  onCambiar: (valor: T) => void;
}) {
  const { c } = useTheme();
  return (
    <View style={[estilos.fila, { borderBottomColor: c.divider }]} accessibilityRole="tablist">
      {opciones.map(o => {
        const elegida = o.valor === valor;
        return (
          <Presionable
            key={o.valor}
            onPress={() => onCambiar(o.valor)}
            accessibilityRole="tab"
            accessibilityState={{ selected: elegida }}
            accessibilityLabel={o.etiqueta}
            contenedorStyle={estilos.parte}
            style={estilos.pestana}
          >
            <Text style={[estilos.texto, { color: elegida ? c.goldInk : c.textSoft }]}>{o.etiqueta}</Text>
            <View style={[estilos.raya, elegida && { backgroundColor: c.gold }]} />
          </Presionable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', borderBottomWidth: 1 },
  parte: { flex: 1 },
  pestana: { minHeight: 48, alignItems: 'center', justifyContent: 'flex-end', gap: 10 },
  texto: { fontFamily: fuentes.redondaFuerte, fontSize: 15, lineHeight: 20 },
  raya: { alignSelf: 'stretch', height: 3, borderRadius: 2 },
});
