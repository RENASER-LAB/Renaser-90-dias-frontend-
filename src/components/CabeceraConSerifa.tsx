import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fuentes } from '../theme/fuentes';
import { useResponsive } from '../theme/responsive';
import { useTheme } from '../theme/ThemeContext';
import { Icon, TAMANO_ICONO } from './Icon';
import { Presionable } from './Presionable';

/**
 * La cabecera de las pantallas del rediseño de Entrenar (2026-12-21, mockup `entrenar-nuevo-habito.html`): la flecha de volver, el
 * título con serifa grande (el acento permitido: un titular corto de 23 px o más, nunca un párrafo) y, a la derecha, un botón o
 * nada. La flecha mide 48 × 48 y es la que sostiene el gesto de volver del sistema de quien la usa (regla §6 de `.arnes/AGENTS.md`).
 */
export function CabeceraConSerifa({
  titulo,
  onVolver,
  etiquetaVolver = 'Volver',
  derecha,
  conMargen = true,
}: {
  titulo: string;
  onVolver: () => void;
  etiquetaVolver?: string;
  derecha?: React.ReactNode;
  /** `false` si el contenedor ya pone el margen lateral. */
  conMargen?: boolean;
}) {
  const { c } = useTheme();
  const { horizontalPadding } = useResponsive();
  return (
    <View style={[estilos.barra, conMargen && { paddingHorizontal: horizontalPadding }]}>
      <Presionable
        onPress={onVolver}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={etiquetaVolver}
        style={estilos.volver}
      >
        <Icon name="arrowLeft" size={TAMANO_ICONO.grande} color={c.textStrong} />
      </Presionable>
      <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={[estilos.titulo, { color: c.textStrong }]}>
        {titulo}
      </Text>
      {derecha ? <View style={estilos.derecha}>{derecha}</View> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  barra: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 8, paddingBottom: 8, minHeight: 66 },
  volver: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginLeft: -12 },
  titulo: { flex: 1, flexShrink: 1, fontFamily: fuentes.serif, fontSize: 35, lineHeight: 42, letterSpacing: -1.9 },
  derecha: { marginRight: -8 },
});
