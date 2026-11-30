import React from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { useTheme } from '../../../theme/ThemeContext';
import { abrirOpcionesDeModeracion } from '../estado/moderacionUi';
import type { DestinoDeModeracion } from '../types/moderacion.types';

/**
 * El «…» de «Más opciones» (spec 061): el único punto de entrada a denunciar y bloquear en las publicaciones, los comentarios y
 * las filas de personas. Área de 48; el ícono de 24 queda alineado con el borde (márgenes negativos, igual que el de moderación).
 * Quien decide si se dibuja es `veMasOpciones`; este botón solo avisa a las hojas.
 */
export function BotonMasOpciones({ destino, estilo }: { destino: DestinoDeModeracion; estilo?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return (
    <Presionable
      onPress={() => abrirOpcionesDeModeracion(destino)}
      accessibilityRole="button"
      accessibilityLabel="Más opciones"
      style={[estilos.boton, estilo]}
    >
      <Icon name="ellipsis" size={TAMANO_ICONO.grande} color={c.textSoft} />
    </Presionable>
  );
}

const estilos = StyleSheet.create({
  boton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginVertical: -6, marginRight: -12 },
});
