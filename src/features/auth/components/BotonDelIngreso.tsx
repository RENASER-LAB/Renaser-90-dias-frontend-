import React from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import { useTheme } from '../../../theme/ThemeContext';
import { fuentes } from '../../../theme/fuentes';
import { Presionable } from '../../../components/Presionable';
import { tacto } from '../../../utils/tacto';

/**
 * El botón principal del ingreso: ancho completo, abajo, en la zona del pulgar, y sube con el teclado (lo pone la pantalla fuera del
 * scroll). Dorado plano, sin sombra (mockup del 2026-12-24).
 *
 * - Se hunde a 0.97 al apoyar el dedo (`Presionable`) y da un «tic» háptico al confirmar el toque.
 * - Cargando: el texto se cambia por el indicador sin que el botón cambie de tamaño, y no se puede volver a tocar.
 * - `apagado`: falta algo (el código incompleto); se ve a media opacidad y no responde.
 */
export function BotonDelIngreso({
  etiqueta,
  cargando,
  onPress,
  apagado = false,
  accesibilidad = etiqueta,
}: {
  etiqueta: string;
  cargando: boolean;
  onPress: () => void;
  apagado?: boolean;
  /** Lo que oye el lector de pantalla si tiene que decir más que el texto del botón. */
  accesibilidad?: string;
}) {
  const { c } = useTheme();

  return (
    <Presionable
      accessibilityRole="button"
      accessibilityLabel={accesibilidad}
      accessibilityState={{ disabled: cargando || apagado, busy: cargando }}
      disabled={cargando || apagado}
      onPress={() => {
        tacto.seleccion();
        onPress();
      }}
      style={[styles.boton, { backgroundColor: c.goldGrad[0], opacity: apagado ? 0.5 : 1 }]}
    >
      {cargando ? (
        <ActivityIndicator color={c.onGold} size="small" />
      ) : (
        <Text style={[styles.texto, { color: c.onGold }]}>{etiqueta}</Text>
      )}
    </Presionable>
  );
}

const styles = StyleSheet.create({
  boton: { minHeight: 56, borderRadius: 18, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  texto: { fontFamily: fuentes.redondaFuerte, fontSize: 17, textAlign: 'center' },
});
