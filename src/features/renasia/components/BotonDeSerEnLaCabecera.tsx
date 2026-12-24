import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { useIsFocused } from '@react-navigation/native';

import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { useTheme } from '../../../theme/ThemeContext';
import { useFuncionalidad } from '../../plataforma/estado/useFuncionalidad';
import { CLAVES } from '../../plataforma/utils/clavesDeLaApp';
import { NOMBRE_ACOMPANANTE } from '../data/agentes';
import { marcarSerEnLaCabecera, pedirAbrirSer } from '../state/serEnLaCabecera';

/**
 * El globo de la cabecera que abre a SER (2026-12-14). Reemplaza al fénix flotante SOLO mientras su pestaña está a la vista
 * (`marcarSerEnLaCabecera`). Mismas reglas que el flotante: si SER no le toca a esta cuenta no se dibuja; en mantenimiento se dibuja y lo dice.
 * La etiqueta es la misma, así que el lector de pantalla y los flujos de Maestro lo encuentran igual.
 */
export function BotonDeSerEnLaCabecera() {
  const { c } = useTheme();
  const enfocada = useIsFocused();
  const chatDeSer = useFuncionalidad(CLAVES.iaChat);
  useEffect(() => (enfocada ? marcarSerEnLaCabecera() : undefined), [enfocada]);
  if (!chatDeSer.disponible) return null;
  return (
    <Presionable
      onPress={pedirAbrirSer}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={`Hablar con ${NOMBRE_ACOMPANANTE}, tu acompañante`}
      accessibilityHint={chatDeSer.prendida ? undefined : 'En mantenimiento'}
      style={estilos.boton}
    >
      <Icon name="messageCircle" size={TAMANO_ICONO.grande} color={c.textStrong} />
    </Presionable>
  );
}

const estilos = StyleSheet.create({
  boton: { width: 44, height: 44, margin: -3, alignItems: 'center', justifyContent: 'center' },
});
