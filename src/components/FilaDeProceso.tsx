import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fuentes } from '../theme/fuentes';
import { useTheme } from '../theme/ThemeContext';
import { Icon, TAMANO_ICONO, type IconName } from './Icon';
import { Presionable } from './Presionable';

/**
 * Una fila de «Mi proceso» en Yo (spec 063 FR-013, mockup «Pasos»): el ícono suelto en la tinta fuerte (sin disco ni sombreado), el nombre,
 * una línea de detalle y el chevron; una línea fina debajo y ninguna caja alrededor. Ajustes usa `FilaDeAjuste`, con el mismo estilo de ícono.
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
      <Icon name={icono} size={TAMANO_ICONO.grande} color={c.textStrong} />
      <View style={estilos.textos}>
        <Text style={[estilos.titulo, { color: c.textStrong }]}>{titulo}</Text>
        {detalle ? <Text style={[t.small, { color: c.textSoft }]}>{detalle}</Text> : null}
      </View>
      <Icon name="chevron" size={TAMANO_ICONO.chico} color={c.chevron} />
    </Presionable>
  );
}

const estilos = StyleSheet.create({
  fila: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderBottomWidth: 1 },
  textos: { flex: 1, minWidth: 0, gap: 2 },
  titulo: { fontFamily: fuentes.media, fontSize: 15, lineHeight: 20, letterSpacing: -0.3 },
});
