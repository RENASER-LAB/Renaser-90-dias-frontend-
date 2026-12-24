import { fuentes } from '../../../theme/fuentes';
import React from 'react';
import { StyleSheet, Text } from 'react-native';

import { Icon, TAMANO_ICONO, type IconName } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { useTheme } from '../../../theme/ThemeContext';
import { tacto } from '../../../utils/tacto';

/**
 * Una opción de «¿Qué pasó?» o «¿Qué harás mañana?» (spec 017): un ícono de línea de 20 y un texto corto («Tiempo», «Otra
 * hora»), en una caja de 48 de alto con esquinas de 13, de dos en dos, (2026-11-03, «Cierra tu día con chips de ícono»).
 *
 * - **Lo que se ve es corto; lo que se oye es entero.** `texto` es lo visible y `etiqueta` el texto completo de siempre
 *   («No me alcanzó el tiempo»): el lector de pantalla dice «No me alcanzó el tiempo, seleccionado».
 * - **Sin animación propia**: se toca decenas de veces al cerrar el día y el cambio tiene que verse en el acto
 *   (`emil-design-eng`); solo se hunde al apretar (`Presionable`) y vibra con `tacto.seleccion()`.
 * - **El estado no es solo color**: el elegido lleva fondo dorado suave, borde dorado y el ícono dorado, y además
 *   `accessibilityState`. Mismo borde y mismo peso de letra elegido o no, para que elegir no ensanche el chip ni corra a
 *   los de al lado.
 */
export function ChipDelCierre({
  etiqueta,
  texto,
  icono,
  elegido,
  onPress,
}: {
  /** El texto completo, para el lector de pantalla. */
  etiqueta: string;
  /** El texto corto que se ve. */
  texto: string;
  icono: IconName;
  elegido: boolean;
  onPress: () => void;
}) {
  const { c, t } = useTheme();
  return (
    <Presionable
      onPress={() => {
        tacto.seleccion();
        onPress();
      }}
      accessibilityRole="radio"
      accessibilityState={{ selected: elegido }}
      accessibilityLabel={etiqueta}
      contenedorStyle={estilos.celda}
      style={[
        estilos.chip,
        { backgroundColor: elegido ? c.goldWash : c.cardBg, borderColor: elegido ? c.gold : c.border },
      ]}
    >
      <Icon name={icono} size={TAMANO_ICONO.normal} color={elegido ? c.goldInk : c.textSoft} />
      <Text style={[t.body, estilos.texto, { color: elegido ? c.textStrong : c.textSoft }]}>
        {texto}
      </Text>
    </Presionable>
  );
}

const estilos = StyleSheet.create({
  /* Dos por fila; con la letra grande en un teléfono angosto el texto baja de renglón dentro del chip. Va en el contenedor de `Presionable`,
     que es quien reparte la fila: en `style` no hacía efecto y salían tres y uno. */
  celda: { flexBasis: '47%', flexGrow: 1, minWidth: 0 },
  chip: {
    minHeight: 48,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: 13,
    borderWidth: 1,
  },
  texto: { flexShrink: 1, fontSize: 15, lineHeight: 20, fontFamily: fuentes.redonda },
});
