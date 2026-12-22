import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Icon } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import { cuandoTocaElHabitoNuevo, type HabitoCreado } from '../utils/nuevoHabito';

/**
 * «Hábito creado» arriba de la lista de su dimensión, con el primer día en que toca y la puerta para verlo en Entrenar (rediseño de Entrenar,
 * 2026-12-21, mockup `entrenar-nuevo-habito.html`). Queda mientras la pantalla siga abierta. Si empieza la semana que viene, Entrenar todavía no lo
 * muestra: dice cuándo empieza y no lleva a ningún lado.
 */
export function FilaDeHabitoCreado({ creado, onVer }: { creado: HabitoCreado; onVer: () => void }) {
  const { c } = useTheme();
  const cuando = cuandoTocaElHabitoNuevo(creado);
  const detalle = (
    <View style={estilos.texto}>
      <Text style={[estilos.titulo, { color: c.textStrong }]}>Hábito creado</Text>
      <Text style={[estilos.detalle, { color: c.success }]} numberOfLines={1}>{creado.titulo}</Text>
      <Text style={[estilos.detalle, { color: c.success }]} numberOfLines={1}>{creado.seVeEnEntrenar ? cuando : `Empieza el ${cuando.charAt(0).toLowerCase()}${cuando.slice(1)}`}</Text>
    </View>
  );
  if (!creado.seVeEnEntrenar) {
    return (
      <View accessible accessibilityLabel={`Hábito creado: ${creado.titulo}. Empieza el ${cuando}`} style={[estilos.fila, { backgroundColor: c.successWash }]}>
        {detalle}
      </View>
    );
  }
  return (
    <Presionable
      onPress={onVer}
      accessibilityRole="button"
      accessibilityLabel={`Hábito creado: ${creado.titulo}, ${cuando}. Ver en Entrenar`}
      style={[estilos.fila, { backgroundColor: c.successWash }]}
    >
      {detalle}
      <Text style={[estilos.ver, { color: c.success }]}>Ver en Entrenar</Text>
      <Icon name="chevron" size={15} color={c.success} />
    </Presionable>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 16, padding: 13, minHeight: 74, marginTop: 6, marginBottom: 12 },
  texto: { flex: 1, minWidth: 0, gap: 3 },
  titulo: { fontFamily: fuentes.seminegrita, fontSize: 15, lineHeight: 19, letterSpacing: -0.3 },
  detalle: { fontFamily: fuentes.media, fontSize: 13.5, lineHeight: 17 },
  ver: { fontFamily: fuentes.seminegrita, fontSize: 13.5, lineHeight: 18 },
});
