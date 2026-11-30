import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../../../theme/ThemeContext';
import { useModeracionOfrecida } from '../estado/moderacionUi';
import { normasParaMostrar } from '../utils/normasAceptadas';

/**
 * Las normas de la comunidad, numeradas. Lo comparten la hoja «Antes de participar» y «Normas y contacto».
 * El texto es el del servidor; solo si no llegó se usa el respaldo local (`normasParaMostrar`).
 */
export function TextoDeLasNormas() {
  const { c, t } = useTheme();
  const { reglas } = useModeracionOfrecida(null);
  const normas = normasParaMostrar(reglas?.texto);
  return (
    <View style={estilos.caja}>
      {normas.introduccion ? <Text style={[t.body, estilos.texto, { color: c.text }]}>{normas.introduccion}</Text> : null}
      {normas.puntos.map((punto, i) => (
        <View key={i} style={estilos.punto}>
          <Text style={[t.body, estilos.numero, { color: c.goldInk }]}>{i + 1}.</Text>
          <Text style={[t.body, estilos.texto, { color: c.text, flex: 1, flexShrink: 1 }]}>{punto}</Text>
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { gap: 10 },
  punto: { flexDirection: 'row', gap: 8 },
  numero: { fontSize: 16, lineHeight: 23, minWidth: 22 },
  texto: { fontSize: 16, lineHeight: 23 },
});
