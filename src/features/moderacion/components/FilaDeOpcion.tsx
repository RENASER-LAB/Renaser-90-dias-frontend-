import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';

/**
 * Una fila de las hojas de denunciar y bloquear: ícono, texto y, debajo, una línea de apoyo. 56 de alto (toque de 48 o más),
 * se hunde al apoyar el dedo (`Presionable`). `peligro` la pinta en el rojo del tema. Apagada, baja a 0,6 de opacidad.
 */
export function FilaDeOpcion({
  icono,
  etiqueta,
  detalle,
  peligro = false,
  apagada = false,
  alTocar,
  accessibilityLabel,
}: {
  icono?: IconName;
  etiqueta: string;
  detalle?: string;
  peligro?: boolean;
  apagada?: boolean;
  alTocar: () => void;
  accessibilityLabel?: string;
}) {
  const { c, t } = useTheme();
  const color = peligro ? c.danger : c.textStrong;
  return (
    <Presionable
      onPress={alTocar}
      disabled={apagada}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? etiqueta}
      accessibilityState={{ disabled: apagada }}
      style={[estilos.fila, { opacity: apagada ? 0.6 : 1 }]}
    >
      {icono ? <Icon name={icono} size={22} color={peligro ? c.danger : c.goldInk} /> : null}
      <View style={{ flex: 1, flexShrink: 1 }}>
        <Text style={[t.body, estilos.etiqueta, { color }]}>{etiqueta}</Text>
        {detalle ? <Text style={[t.body, estilos.detalle, { color: c.textSoft }]}>{detalle}</Text> : null}
      </View>
    </Presionable>
  );
}

const estilos = StyleSheet.create({
  fila: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 20, paddingVertical: 12 },
  etiqueta: { fontSize: 17, fontFamily: fuentes.media },
  detalle: { fontSize: 15, lineHeight: 21, marginTop: 2 },
});
