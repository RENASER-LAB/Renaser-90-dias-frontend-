import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Icon, TAMANO_ICONO, type IconName } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { useTheme } from '../../../theme/ThemeContext';
import { letraDeHoy } from './estiloDeHoy';

/** El título de cada bloque de Hoy con su enlace a la derecha («Agenda ›», «Entrenar ›»). El enlace mide 44 de alto. */
export function TituloDeSeccionDeHoy({
  titulo,
  enlace,
  icono,
  onPress,
}: {
  titulo: string;
  enlace?: string;
  /** Va antes del texto del enlace (el amanecer de «Bienvenida»). */
  icono?: IconName;
  onPress?: () => void;
}) {
  const { c } = useTheme();
  return (
    <View style={estilos.fila}>
      <Text accessibilityRole="header" style={[letraDeHoy.seccion, estilos.titulo, { color: c.textStrong }]}>
        {titulo}
      </Text>
      {enlace && onPress ? (
        <Presionable onPress={onPress} accessibilityRole="button" accessibilityLabel={enlace} style={estilos.enlace}>
          {icono ? <Icon name={icono} size={TAMANO_ICONO.chico} color={c.textSoft} /> : null}
          <Text style={[letraDeHoy.enlace, { color: c.textSoft }]}>{enlace}</Text>
          <Icon name="chevron" size={TAMANO_ICONO.chico} color={c.textSoft} />
        </Presionable>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 44 },
  titulo: { flexShrink: 1 },
  enlace: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingLeft: 8 },
});
