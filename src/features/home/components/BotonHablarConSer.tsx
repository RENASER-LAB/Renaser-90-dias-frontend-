import React from 'react';
import { StyleSheet, Text } from 'react-native';

import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { useTheme } from '../../../theme/ThemeContext';
import { letraDeHoy } from './estiloDeHoy';
import type { BotonDeVozDeLaTarjeta } from './TarjetaAccionDeHoy';

/** «Hablar con SER» como enlace, bajo la frase (en Hoy y en la Bienvenida). Tocar y mantener hacen lo mismo que hacía el orbe. */
export function BotonHablarConSer({ voz, centrado = false }: { voz: BotonDeVozDeLaTarjeta; centrado?: boolean }) {
  const { c } = useTheme();
  if (!voz) return null;
  return (
    <Presionable
      onPress={voz.onTocar}
      onLongPress={voz.onMantener}
      disabled={voz.apagado}
      accessibilityRole="button"
      accessibilityLabel="Hablar con SER"
      accessibilityHint={voz.onMantener ? 'Mantén presionado para cerrar la conversación' : undefined}
      accessibilityState={{ disabled: voz.apagado }}
      contenedorStyle={centrado ? estilos.centrado : estilos.alInicio}
      style={[estilos.boton, { opacity: voz.apagado ? 0.5 : 1 }]}
    >
      <Icon name="audioLines" size={TAMANO_ICONO.normal} color={c.goldInk} />
      <Text style={[letraDeHoy.boton, { color: c.goldInk }]}>Hablar con SER</Text>
    </Presionable>
  );
}

const estilos = StyleSheet.create({
  alInicio: { alignSelf: 'flex-start' },
  centrado: { alignSelf: 'center' },
  boton: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
});
