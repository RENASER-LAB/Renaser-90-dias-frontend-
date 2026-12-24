import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fuentes } from '../theme/fuentes';
import { useTheme } from '../theme/ThemeContext';
import { Icon, TAMANO_ICONO, type IconName } from './Icon';
import { Presionable } from './Presionable';

/**
 * Una fila de «Mi proceso» en Yo (rediseño del 2026-12-14, mockup `aprendiz.html` del dueño): el ícono en un disco crema, el nombre, una línea
 * de detalle y el chevron; una línea fina debajo y ninguna caja alrededor. Ajustes sigue con `FilaDeAjuste` (cajas por grupo): son listas de
 * opciones, esto es por dónde se entra a cada parte del programa.
 */
export function FilaDeProceso({
  icono,
  titulo,
  detalle,
  etiqueta,
  onPress,
}: {
  icono: IconName;
  titulo: string;
  detalle?: string | null;
  /** Lo que oye el lector de pantalla, si tiene que decir más que el título y el detalle. */
  etiqueta?: string;
  onPress: () => void;
}) {
  const { c, t } = useTheme();
  return (
    <Presionable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={etiqueta ?? (detalle ? `${titulo}. ${detalle}` : titulo)}
      style={[estilos.fila, { borderBottomColor: c.divider }]}
    >
      <View style={[estilos.disco, { backgroundColor: c.goldWash }]}>
        <Icon name={icono} size={TAMANO_ICONO.normal} color={c.goldInk} />
      </View>
      <View style={estilos.textos}>
        <Text style={[estilos.titulo, { color: c.textStrong }]}>{titulo}</Text>
        {detalle ? <Text style={[t.small, { color: c.textSoft }]}>{detalle}</Text> : null}
      </View>
      <Icon name="chevron" size={TAMANO_ICONO.chico} color={c.chevron} />
    </Presionable>
  );
}

const estilos = StyleSheet.create({
  fila: { minHeight: 73, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1 },
  disco: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  textos: { flex: 1, minWidth: 0, gap: 2 },
  titulo: { fontFamily: fuentes.seminegrita, fontSize: 16, lineHeight: 21, letterSpacing: -0.4 },
});
